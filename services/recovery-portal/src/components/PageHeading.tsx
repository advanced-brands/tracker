import { Body1, Title1 } from '@fluentui/react-components';
import type { ReactNode } from 'react';

interface PageHeadingProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeading({ eyebrow, title, description, action }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <Title1 as="h1" className="page-title">{title}</Title1>
        <Body1 className="page-description">{description}</Body1>
      </div>
      {action ? <div className="page-heading__action">{action}</div> : null}
    </div>
  );
}
