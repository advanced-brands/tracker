import { Button, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger, Tooltip } from '@fluentui/react-components';
import { BeakerRegular, ChevronDownRegular } from '@fluentui/react-icons';
import { getPreviewDataState, setPreviewDataState, type PreviewDataState } from '../api/previewState';
import { useSyncExternalStore } from 'react';
import { subscribeToPreviewState } from '../api/previewState';

const states: { value: PreviewDataState; label: string }[] = [
  { value: 'data', label: 'Populated data' },
  { value: 'loading', label: 'Loading skeleton' },
  { value: 'empty', label: 'Empty state' },
  { value: 'error', label: 'Error state' },
];

export function DevStateSwitcher() {
  const state = useSyncExternalStore(subscribeToPreviewState, getPreviewDataState, () => 'data');
  if (!import.meta.env.DEV) {
    return null;
  }

  const selectedLabel = states.find((option) => option.value === state)?.label ?? 'Populated data';
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Tooltip content="Preview data states" relationship="label">
          <Button
            className="state-switcher"
            appearance="primary"
            icon={<BeakerRegular />}
            iconPosition="after"
            aria-label={`Preview state: ${selectedLabel}`}
          >
            Preview: {selectedLabel}
            <ChevronDownRegular />
          </Button>
        </Tooltip>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {states.map((option) => (
            <MenuItem
              key={option.value}
              onClick={() => setPreviewDataState(option.value)}
              aria-current={option.value === state ? 'true' : undefined}
            >
              {option.label}
            </MenuItem>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
