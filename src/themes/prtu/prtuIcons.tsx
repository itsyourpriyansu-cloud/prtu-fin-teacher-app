import React from 'react';
import type {IconName} from '@astryxdesign/core/Icon';
import type {ReactNode} from 'react';
import {
  AccountAlertCircle,
  AccountAlertTriangle,
  AccountCalendar,
  AccountClock,
  AccountEyeClosed1,
  AccountInformationCircle,
  BasicCheck,
  BasicCheckCircle,
  BasicClose,
  BasicCopy,
  BasicLink,
  BasicList,
  BasicMore,
  BasicSearch,
  BasicUpload,
  TradeArrowDown,
  TradeArrowUp,
  TradeChevronDown,
  TradeChevronLeft,
  TradeChevronRight,
  TradeFilters2,
} from 'finicon';

const iconProps = {
  width: '1em',
  height: '1em',
  'aria-hidden': true as const,
};

export const prtuIconRegistry: Partial<Record<IconName, ReactNode>> = {
  close: <BasicClose {...iconProps} />,
  chevronDown: <TradeChevronDown {...iconProps} />,
  chevronLeft: <TradeChevronLeft {...iconProps} />,
  chevronRight: <TradeChevronRight {...iconProps} />,
  check: <BasicCheck {...iconProps} />,
  success: <BasicCheckCircle {...iconProps} />,
  error: <AccountAlertCircle {...iconProps} />,
  warning: <AccountAlertTriangle {...iconProps} />,
  info: <AccountInformationCircle {...iconProps} />,
  calendar: <AccountCalendar {...iconProps} />,
  clock: <AccountClock {...iconProps} />,
  search: <BasicSearch {...iconProps} />,
  funnel: <TradeFilters2 {...iconProps} />,
  upload: <BasicUpload {...iconProps} />,
  copy: <BasicCopy {...iconProps} />,
  arrowUp: <TradeArrowUp {...iconProps} />,
  arrowDown: <TradeArrowDown {...iconProps} />,
  eyeSlash: <AccountEyeClosed1 {...iconProps} />,
  moreHorizontal: <BasicMore {...iconProps} />,
  menu: <BasicList {...iconProps} />,
  externalLink: <BasicLink {...iconProps} />,
};
