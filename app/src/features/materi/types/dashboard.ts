export type StepStatus = 'completed' | 'active' | 'locked';

export type StepType = 'material' | 'quiz' | 'troubleshoot' | 'practical';

export interface MateriSubTopic {
  id: string;
  topicNumber: number;
  title: string;
  description: string;
  route:
    | '/materi/tahap-1'
    | '/materi/tahap-2'
    | '/materi/tahap-3'
    | '/materi/tahap-4'
    | '/materi/tahap-5';
}

export interface TimelineStepItem {
  id: string;
  stepNumber: number;
  type: StepType;
  status: StepStatus;
  title: string;
  description: string;
  score?: number;
  conditionText?: string;
  buttonLabel?: string;
  topics?: MateriSubTopic[];
}

export interface LearningModule {
  id: string;
  moduleNumber: number;
  title: string;
  description: string;
  status: 'in_progress' | 'ready' | 'locked';
  progressPercentage: number;
  steps: TimelineStepItem[];
}

export interface StudentProfile {
  name: string;
  progressPercentage: number;
  program: string;
  semester: string;
  initials: string;
}
