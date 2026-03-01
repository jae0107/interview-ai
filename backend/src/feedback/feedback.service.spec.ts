import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { Feedback } from './feedback.schema';
import { Interview } from '../interview/interview.schema';

const mockFeedbackModel = {
  findOne: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
};

const mockInterviewModel = {
  findOne: jest.fn(),
};

describe('FeedbackService', () => {
  let service: FeedbackService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        { provide: getModelToken(Feedback.name), useValue: mockFeedbackModel },
        { provide: getModelToken(Interview.name), useValue: mockInterviewModel },
      ],
    }).compile();

    service = module.get<FeedbackService>(FeedbackService);
    jest.clearAllMocks();
  });

  describe('generateFeedback', () => {
    it('should throw NotFoundException if no completed interview', async () => {
      mockInterviewModel.findOne.mockResolvedValue(null);
      await expect(service.generateFeedback('id', 'user1')).rejects.toThrow(NotFoundException);
    });

    it('should return existing feedback if already generated', async () => {
      const mockInterview = { _id: 'i1', userId: 'u1', qa: [], status: 'completed' };
      const mockFeedback = { _id: 'f1', scores: [], overallSummary: 'test' };
      mockInterviewModel.findOne.mockResolvedValue(mockInterview);
      mockFeedbackModel.findOne.mockResolvedValue(mockFeedback);

      const result = await service.generateFeedback('i1', 'u1');
      expect(result).toEqual(mockFeedback);
      expect(mockFeedbackModel.create).not.toHaveBeenCalled();
    });

    it('should generate and save new feedback', async () => {
      const qa = [
        { question: 'Tell me about yourself', answer: 'I am a software engineer with 5 years of experience building scalable web applications and leading teams.' },
        { question: 'Describe a challenge', answer: 'I once had to migrate a monolithic application to microservices under a tight deadline.' },
      ];
      const mockInterview = { _id: 'i1', userId: 'u1', qa, status: 'completed' };
      const savedFeedback = { _id: 'f1', scores: [], overallSummary: '' };

      mockInterviewModel.findOne.mockResolvedValue(mockInterview);
      mockFeedbackModel.findOne.mockResolvedValue(null);
      mockFeedbackModel.create.mockResolvedValue(savedFeedback);

      const result = await service.generateFeedback('i1', 'u1');
      expect(mockFeedbackModel.create).toHaveBeenCalledTimes(1);
      const createArg = mockFeedbackModel.create.mock.calls[0][0];
      expect(createArg.scores).toHaveLength(3);
      expect(createArg.scores[0].skill).toBe('Communication');
      expect(createArg.scores[0].score).toBeGreaterThanOrEqual(20);
      expect(createArg.scores[0].score).toBeLessThanOrEqual(100);
    });
  });

  describe('streamFeedback', () => {
    it('should return an Observable', () => {
      mockInterviewModel.findOne.mockResolvedValue(null);
      const obs = service.streamFeedback('i1', 'u1');
      expect(obs).toBeDefined();
      expect(typeof obs.subscribe).toBe('function');
    });
  });
});
