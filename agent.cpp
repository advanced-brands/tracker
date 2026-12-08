#define WIN32_LEAN_AND_MEAN

#include <windows.h>
#include <winsock2.h>
#include <ws2tcpip.h>

#include <atomic>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#pragma comment(lib, "ws2_32.lib")

namespace {

constexpr int kDefaultPort = 47831;
constexpr char kServiceName[] = "BeaconRecoveryAgent";

SERVICE_STATUS_HANDLE g_statusHandle = nullptr;
SERVICE_STATUS g_status{};
HANDLE g_stopEvent = nullptr;
std::atomic<bool> g_running{true};

int AgentPort() {
    char value[16] = {};
    DWORD length = GetEnvironmentVariableA("BEACON_AGENT_PORT", value, sizeof(value));
    if (length != 0 && length < sizeof(value)) {
        int port = std::atoi(value);
        if (port > 0 && port <= 65535) {
            return port;
        }
    }
    return kDefaultPort;
}

std::string JsonEscape(const std::string& value) {
    std::string escaped;
    escaped.reserve(value.size());
    for (unsigned char character : value) {
        switch (character) {
            case '"': escaped += "\\\""; break;
            case '\\': escaped += "\\\\"; break;
            case '\b': escaped += "\\b"; break;
            case '\f': escaped += "\\f"; break;
            case '\n': escaped += "\\n"; break;
            case '\r': escaped += "\\r"; break;
            case '\t': escaped += "\\t"; break;
            default:
                if (character < 0x20) {
                    char buffer[7];
                    _snprintf_s(buffer, sizeof(buffer), _TRUNCATE, "\\u%04x", character);
                    escaped += buffer;
                } else {
                    escaped += static_cast<char>(character);
                }
        }
    }
    return escaped;
}

std::string HostName() {
    char name[256] = {};
    DWORD length = sizeof(name);
    if (GetComputerNameA(name, &length) != 0) {
        return name;
    }
    return "unknown";
}

std::string Nickname() {
    char value[256] = {};
    DWORD length = GetEnvironmentVariableA("BEACON_DEVICE_NICKNAME", value, sizeof(value));
    if (length != 0 && length < sizeof(value)) {
        return value;
    }
    return HostName();
}

std::string WindowsBuild() {
    typedef NTSTATUS(WINAPI* RtlGetVersionFn)(OSVERSIONINFOEXW*);
    HMODULE ntdll = GetModuleHandleA("ntdll.dll");
    if (ntdll == nullptr) {
        return "unknown";
    }

    auto rtlGetVersion =
        reinterpret_cast<RtlGetVersionFn>(GetProcAddress(ntdll, "RtlGetVersion"));
    if (rtlGetVersion == nullptr) {
        return "unknown";
    }

    OSVERSIONINFOEXW info{};
    info.dwOSVersionInfoSize = sizeof(info);
    if (rtlGetVersion(&info) != 0) {
        return "unknown";
    }

    char buffer[64];
    _snprintf_s(
        buffer,
        sizeof(buffer),
        _TRUNCATE,
        "%lu.%lu build %lu",
        info.dwMajorVersion,
        info.dwMinorVersion,
        info.dwBuildNumber);
    return buffer;
}

std::string StatusJson() {
    ULONGLONG uptimeSeconds = GetTickCount64() / 1000;
    char buffer[4096];
    _snprintf_s(
        buffer,
        sizeof(buffer),
        _TRUNCATE,
        "{"
        "\"service\":\"Beacon Recovery Agent\","
        "\"status\":\"healthy\","
        "\"hostname\":\"%s\","
        "\"deviceNickname\":\"%s\","
        "\"platform\":\"windows\","
        "\"os\":\"%s\","
        "\"uptimeSeconds\":%llu,"
        "\"loopbackOnly\":true"
        "}",
        JsonEscape(HostName()).c_str(),
        JsonEscape(Nickname()).c_str(),
        JsonEscape(WindowsBuild()).c_str(),
        uptimeSeconds);
    return buffer;
}

void SendResponse(SOCKET client, int statusCode, const char* reason,
                  const char* contentType, const std::string& body) {
    std::string response =
        "HTTP/1.1 " + std::to_string(statusCode) + " " + reason + "\r\n"
        "Content-Type: " + contentType + "\r\n"
        "Content-Length: " + std::to_string(body.size()) + "\r\n"
        "Cache-Control: no-store\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "X-Content-Type-Options: nosniff\r\n"
        "Connection: close\r\n\r\n" +
        body;

    const char* data = response.data();
    size_t remaining = response.size();
    while (remaining > 0) {
        int sent = send(client, data, static_cast<int>(remaining), 0);
        if (sent <= 0) {
            break;
        }
        data += sent;
        remaining -= static_cast<size_t>(sent);
    }
}

DWORD WINAPI HttpServerThread(LPVOID) {
    WSADATA data{};
    if (WSAStartup(MAKEWORD(2, 2), &data) != 0) {
        return 1;
    }

    SOCKET server = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (server == INVALID_SOCKET) {
        WSACleanup();
        return 1;
    }

    sockaddr_in address{};
    address.sin_family = AF_INET;
    address.sin_port = htons(static_cast<u_short>(AgentPort()));
    InetPtonA(AF_INET, "127.0.0.1", &address.sin_addr);

    if (bind(server, reinterpret_cast<sockaddr*>(&address), sizeof(address)) ==
            SOCKET_ERROR ||
        listen(server, SOMAXCONN) == SOCKET_ERROR) {
        closesocket(server);
        WSACleanup();
        return 1;
    }

    DWORD timeoutMilliseconds = 250;
    setsockopt(
        server,
        SOL_SOCKET,
        SO_RCVTIMEO,
        reinterpret_cast<const char*>(&timeoutMilliseconds),
        sizeof(timeoutMilliseconds));

    while (g_running.load()) {
        SOCKET client = accept(server, nullptr, nullptr);
        if (client == INVALID_SOCKET) {
            int error = WSAGetLastError();
            if (error == WSAEWOULDBLOCK || error == WSAEINTR) {
                continue;
            }
            continue;
        }

        char request[4096] = {};
        int received = recv(client, request, sizeof(request) - 1, 0);
        if (received > 0) {
            std::string message(request, static_cast<size_t>(received));
            if (message.rfind("OPTIONS ", 0) == 0) {
                SendResponse(client, 204, "No Content", "text/plain", "");
            } else if (message.rfind("GET /health ", 0) == 0 ||
                       message.rfind("GET /api/status ", 0) == 0 ||
                       message.rfind("GET / ", 0) == 0) {
                SendResponse(
                    client,
                    200,
                    "OK",
                    "application/json",
                    StatusJson());
            } else {
                SendResponse(
                    client,
                    404,
                    "Not Found",
                    "application/json",
                    "{\"status\":\"not_found\",\"loopbackOnly\":true}");
            }
        }
        closesocket(client);
    }

    closesocket(server);
    WSACleanup();
    return 0;
}

void SetServiceStatus(DWORD state, DWORD exitCode = NO_ERROR,
                      DWORD waitHint = 0) {
    g_status.dwServiceType = SERVICE_WIN32_OWN_PROCESS;
    g_status.dwControlsAccepted =
        state == SERVICE_START_PENDING ? 0 : SERVICE_ACCEPT_STOP | SERVICE_ACCEPT_SHUTDOWN;
    g_status.dwCurrentState = state;
    g_status.dwWin32ExitCode = exitCode;
    g_status.dwWaitHint = waitHint;

    if (g_statusHandle != nullptr) {
        SetServiceStatus(g_statusHandle, &g_status);
    }
}

void WINAPI ServiceControl(DWORD control) {
    if (control == SERVICE_CONTROL_STOP || control == SERVICE_CONTROL_SHUTDOWN) {
        SetServiceStatus(SERVICE_STOP_PENDING, NO_ERROR, 5000);
        g_running.store(false);
        if (g_stopEvent != nullptr) {
            SetEvent(g_stopEvent);
        }
    }
}

void WINAPI ServiceMain(DWORD, LPSTR*) {
    g_statusHandle = RegisterServiceCtrlHandlerA(kServiceName, ServiceControl);
    if (g_statusHandle == nullptr) {
        return;
    }

    g_status.dwServiceType = SERVICE_WIN32_OWN_PROCESS;
    g_status.dwCurrentState = SERVICE_START_PENDING;
    g_status.dwControlsAccepted = 0;
    SetServiceStatus(SERVICE_START_PENDING, NO_ERROR, 5000);

    g_stopEvent = CreateEventA(nullptr, TRUE, FALSE, nullptr);
    HANDLE serverThread = CreateThread(nullptr, 0, HttpServerThread, nullptr, 0, nullptr);
    SetServiceStatus(SERVICE_RUNNING);

    if (g_stopEvent != nullptr) {
        WaitForSingleObject(g_stopEvent, INFINITE);
    }
    g_running.store(false);

    if (serverThread != nullptr) {
        WaitForSingleObject(serverThread, 5000);
        CloseHandle(serverThread);
    }
    if (g_stopEvent != nullptr) {
        CloseHandle(g_stopEvent);
        g_stopEvent = nullptr;
    }

    SetServiceStatus(SERVICE_STOPPED);
}

int RunConsole() {
    g_running.store(true);
    HANDLE serverThread = CreateThread(nullptr, 0, HttpServerThread, nullptr, 0, nullptr);
    if (serverThread == nullptr) {
        return 1;
    }

    printf(
        "Beacon Recovery Agent is listening on http://127.0.0.1:%d\n"
        "Press Ctrl+C to stop.\n",
        AgentPort());
    while (g_running.load()) {
        Sleep(250);
    }

    WaitForSingleObject(serverThread, 5000);
    CloseHandle(serverThread);
    return 0;
}

} // namespace

int main(int argc, char* argv[]) {
    bool consoleMode = false;
    for (int index = 1; index < argc; ++index) {
        if (_stricmp(argv[index], "--console") == 0 ||
            _stricmp(argv[index], "/console") == 0) {
            consoleMode = true;
        }
    }

    if (consoleMode) {
        SetConsoleCtrlHandler(
            []([[maybe_unused]] DWORD control) -> BOOL {
                g_running.store(false);
                return TRUE;
            },
            TRUE);
        return RunConsole();
    }

    SERVICE_TABLE_ENTRYA table[] = {
        {const_cast<char*>(kServiceName), ServiceMain},
        {nullptr, nullptr},
    };
    if (StartServiceCtrlDispatcherA(table) == 0) {
        return RunConsole();
    }
    return 0;
}
