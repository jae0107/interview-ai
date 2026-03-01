import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { InterviewService, INTERVIEW_QUESTIONS } from './interview.service';
import { Interview } from './interview.schema';

const mockInterviewModel = {
  create: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  find: jest.fn(),
};

describe('InterviewService', () => {
  let service: InterviewService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InterviewService,
        { provide: getModelToken(Interview.name), useValue: mockInterviewModel },
      ],
    }).compile();

    service = module.get<InterviewService>(InterviewService);
    jest.clearAllMocks();
  });

  describe('getQuestions', () => {
    it('should return exactly 5 questions', () => {
      const result = service.getQuestions();
      expect(result.questions).toHaveLength(5);
      expect(result.questions).toEqual(INTERVIEW_QUESTIONS);
    });
  });

  describe('submit', () => {
    it('should submit interview answers', async () => {
      const mockInterview = {
        _id: 'interview123',
        userId: 'user123',
        qa: [{ question: 'Q1', answer: 'A1', order: 0 }],
        status: 'completed',
      };
      mockInterviewModel.findOneAndUpdate.mockResolvedValue(mockInterview);

      const result = await service.submit('user123', {
        qa: [{ question: 'Q1', answer: 'A1', order: 0 }],
      });

      expect(result.status).toBe('completed');
      expect(mockInterviewModel.findOneAndUpdate).toHaveBeenCalledWith(
        { userId: 'user123', status: 'in_progress' },
        { qa: [{ question: 'Q1', answer: 'A1', order: 0 }], status: 'completed' },
        { new: true, upsert: true },
      );
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException if interview not found', async () => {
      mockInterviewModel.findOne.mockResolvedValue(null);
      await expect(service.findOne('badid', 'user123')).rejects.toThrow(NotFoundException);
    });

    it('should return interview if found', async () => {
      const mockInterview = { _id: 'interview123', userId: 'user123' };
      mockInterviewModel.findOne.mockResolvedValue(mockInterview);
      const result = await service.findOne('interview123', 'user123');
      expect(result._id).toBe('interview123');
    });
  });
});
