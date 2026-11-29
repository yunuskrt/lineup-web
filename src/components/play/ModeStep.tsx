import React, { type ReactNode, type RefObject } from 'react';
import JoinRoom from '@/components/play/JoinRoom';
import ModeChoice from '@/components/play/ModeChoice';
import {
  STEP_ACTIONS,
  STEP_BAR,
  STEP_HEADING,
  STEP_NEXT,
} from '@/components/play/styles';
import { BOARD_SECTION } from '@/styles/classes';
import type { ModeOption } from '@/types/play';
import type { ProAccess } from '@/types/pro';

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  option: ModeOption | null;
  onChange: (option: ModeOption) => void;
  // A deliberate pick, which moves on to the filters
  onPick: (option: ModeOption) => void;
  practiceAccess: ProAccess;
  // The solo runs-left or cap line
  allowance: ReactNode;
  joinParams: URLSearchParams | null;
  initialCode: string;
  onNext: () => void;
  nextRef: RefObject<HTMLButtonElement | null>;
};

const ModeStep = ({
  headingRef,
  option,
  onChange,
  onPick,
  practiceAccess,
  allowance,
  joinParams,
  initialCode,
  onNext,
  nextRef,
}: Props) => {
  return (
    <>
      <section aria-labelledby="play-step-mode" className={BOARD_SECTION}>
        <h2
          ref={headingRef}
          id="play-step-mode"
          tabIndex={-1}
          className={STEP_HEADING}
        >
          Choose a mode
        </h2>
        {/* Joining skips filters: the creator's set applies */}
        <JoinRoom filterParams={joinParams} initialCode={initialCode} />
        <ModeChoice
          option={option}
          onChange={onChange}
          onPick={onPick}
          practiceAccess={practiceAccess}
          isLegendHidden
        />
        {allowance}
      </section>
      <div className={STEP_BAR}>
        <div className={STEP_ACTIONS}>
          <button
            ref={nextRef}
            type="button"
            disabled={!option}
            onClick={onNext}
            className={STEP_NEXT}
          >
            Next: filters
          </button>
        </div>
      </div>
    </>
  );
};

export default ModeStep;
