import { modulesData, materiTopics, defaultStudent } from './dashboardData';

describe('Dashboard curriculum data integrity', () => {
  it('structures Module 1 into Materi 1-5, Simulasi, Troubleshooting, and Evaluasi', () => {
    expect(materiTopics).toHaveLength(5);
    expect(materiTopics.map((t) => ({ id: t.id, topicNumber: t.topicNumber, route: t.route }))).toEqual([
      { id: 'm1-s1', topicNumber: 1, route: '/materi/tahap-1' },
      { id: 'm1-s2', topicNumber: 2, route: '/materi/tahap-2' },
      { id: 'm1-s3', topicNumber: 3, route: '/materi/tahap-3' },
      { id: 'm1-s4', topicNumber: 4, route: '/materi/tahap-4' },
      { id: 'm1-s5', topicNumber: 5, route: '/materi/tahap-5' },
    ]);
    expect(materiTopics[2]).toMatchObject({
      id: 'm1-s3',
      topicNumber: 3,
      title: 'Diagram Blok Penerima Radio (AM/FM)',
      route: '/materi/tahap-3',
    });
    expect(modulesData[0]?.steps.map((s) => s.type)).toEqual([
      'material',
      'practical',
      'troubleshoot',
      'quiz',
    ]);
    expect(modulesData[0]?.steps[0]?.topics).toHaveLength(5);
  });

  it('validates default student structure', () => {
    expect(defaultStudent.name).toBe('Aris Pratama');
    expect(defaultStudent.progressPercentage).toBeGreaterThanOrEqual(0);
    expect(defaultStudent.progressPercentage).toBeLessThanOrEqual(100);
    expect(defaultStudent.program).toContain('TAV');
    expect(defaultStudent.initials).toBe('AP');
  });

  it('contains a single valid learning module', () => {
    expect(modulesData).toHaveLength(1);

    for (const mod of modulesData) {
      expect(mod.id).toBeTruthy();
      expect(mod.moduleNumber).toBeGreaterThan(0);
      expect(mod.title.length).toBeGreaterThan(0);
      expect(mod.description.length).toBeGreaterThan(0);
      expect(mod.steps.length).toBeGreaterThan(0);

      // Verify steps sequential numbering
      mod.steps.forEach((step, idx) => {
        expect(step.stepNumber).toBe(idx + 1);
        expect(step.title.length).toBeGreaterThan(0);
        expect(step.description.length).toBeGreaterThan(0);
        expect(['completed', 'active', 'locked']).toContain(step.status);

        if (step.status === 'locked') {
          expect(step.conditionText).toBeDefined();
        }
      });
    }
  });
});
