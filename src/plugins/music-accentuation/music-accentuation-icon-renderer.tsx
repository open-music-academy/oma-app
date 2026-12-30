import React from 'react';
import { ICON } from './constants.ts';
import HintIcon from '../../components/icons/music-accentuation/hint-icon.jsx';
import MelodyIcon from '../../components/icons/music-accentuation/melody-icon.jsx';
import RhythmIcon from '../../components/icons/music-accentuation/rhythm-icon.jsx';
import HarmonyIcon from '../../components/icons/music-accentuation/harmony-icon.jsx';
import PlayingIcon from '../../components/icons/music-accentuation/playing-icon.jsx';
import ReadingIcon from '../../components/icons/music-accentuation/reading-icon.jsx';
import MovementIcon from '../../components/icons/music-accentuation/movement-icon.jsx';
import ResearchIcon from '../../components/icons/music-accentuation/research-icon.jsx';
import AssignmentIcon from '../../components/icons/music-accentuation/assignment-icon.jsx';
import StandardSolutionIcon from '../../components/icons/music-accentuation/standard-solution-icon.jsx';
import type { MusicAccentuationContent } from './music-accentuation-info.tsx';

type MusicAccentuationIconRendererProps = {
  icon: MusicAccentuationContent['icon'];
  className?: string;
};

function MusicAccentuationIconRenderer({ icon, className }: MusicAccentuationIconRendererProps) {
  switch (icon) {
    case ICON.assignment:
      return (
        <div className={className}>
          <AssignmentIcon />
        </div>
      );
    case ICON.harmony:
      return (
        <div className={className}>
          <HarmonyIcon />
        </div>
      );
    case ICON.hint:
      return (
        <div className={className}>
          <HintIcon />
        </div>
      );
    case ICON.melody:
      return (
        <div className={className}>
          <MelodyIcon />
        </div>
      );
    case ICON.movement:
      return (
        <div className={className}>
          <MovementIcon />
        </div>
      );
    case ICON.playing:
      return (
        <div className={className}>
          <PlayingIcon />
        </div>
      );
    case ICON.reading:
      return (
        <div className={className}>
          <ReadingIcon />
        </div>
      );
    case ICON.research:
      return (
        <div className={className}>
          <ResearchIcon />
        </div>
      );
    case ICON.rhythm:
      return (
        <div className={className}>
          <RhythmIcon />
        </div>
      );
    case ICON.standardSolution:
      return (
        <div className={className}>
          <StandardSolutionIcon />
        </div>
      );
    default:
      return null;
  }
}

export default MusicAccentuationIconRenderer;
