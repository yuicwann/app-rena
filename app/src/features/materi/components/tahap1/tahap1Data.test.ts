import {
  AM_BLOCK_FUNCTIONS,
  FM_BLOCK_FUNCTIONS,
  RECEIVER_COMPARE_ROWS,
  RECEIVER_FOUR_STAGES,
  RECEIVER_SYSTEMS,
  TUNING_SUMMARY_ROWS,
  TUNING_SYSTEMS,
  getDiagramConfig,
  getDiagramNode,
} from './tahap1Data';

describe('tahap1Data curriculum structure and diagram helpers', () => {
  it('safely falls back to the first block node when index exceeds AM node count', () => {
    expect(getDiagramNode('am', 7).id).toBe('ant');
    expect(getDiagramNode('fm', 7).id).toBe('af');
  });

  it('contains complete structured curriculum content for topics 1, 2, and 3', () => {
    expect(RECEIVER_FOUR_STAGES).toHaveLength(4);
    expect(Object.keys(RECEIVER_SYSTEMS)).toEqual(['superheterodyne', 'straight']);
    expect(RECEIVER_COMPARE_ROWS).toHaveLength(3);
    expect(TUNING_SYSTEMS).toHaveLength(6);
    expect(TUNING_SUMMARY_ROWS).toHaveLength(6);
    expect(getDiagramConfig('fm').nodes).toHaveLength(8);
    expect(getDiagramConfig('am').nodes).toHaveLength(6);
    expect(AM_BLOCK_FUNCTIONS).toHaveLength(5);
    expect(FM_BLOCK_FUNCTIONS).toHaveLength(10);
  });
});
