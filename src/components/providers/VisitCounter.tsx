'use client';

import React from 'react';
import { Analytics } from '@vercel/analytics/next';
import { withoutParams } from '@/lib/observability/visits';

type Props = {};

const VisitCounter = ({}: Props) => {
  return <Analytics beforeSend={withoutParams} />;
};

export default VisitCounter;
