import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../src/auth/user.schema';
import { Interview } from '../src/interview/interview.schema';
import { Feedback } from '../src/feedback/feedback.schema';

describe('Interview App (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let interviewId: string;

  const mockUserModel = {
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };
  const mockInterviewModel = {
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    find: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) }),
    create: jest.fn(),
  };
  const mockFeedbackModel = {
    findOne: jest.fn(),
    find: jest.fn().mockReturnValue({
      populate: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) }),
    }),
    create: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getModelToken(User.name))
      .useValue(mockUserModel)
      .overrideProvider(getModelToken(Interview.name))
      .useValue(mockInterviewModel)
      .overrideProvider(getModelToken(Feedback.name))
      .useValue(mockFeedbackModel)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    it('POST /api/auth/register - should register user', async () => {
      const mockUser = { _id: 'user1', email: 'test@example.com', name: 'Test' };
      mockUserModel.findOne.mockResolvedValue(null);
      mockUserModel.create.mockResolvedValue(mockUser);

      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: 'password123' })
        .expect(201);

      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('test@example.com');
      token = res.body.token;
    });

    it('POST /api/auth/login - should fail with wrong password', async () => {
      const bcrypt = require('bcryptjs');
      const mockUser = { _id: 'user1', email: 'test@example.com', password: await bcrypt.hash('correct', 10), name: 'Test' };
      mockUserModel.findOne.mockResolvedValue(mockUser);

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(401);
    });

    it('POST /api/auth/register - should reject duplicate email', async () => {
      mockUserModel.findOne.mockResolvedValue({ email: 'test@example.com' });

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test2', email: 'test@example.com', password: 'password123' })
        .expect(409);
    });
  });

  describe('Interviews', () => {
    it('GET /api/interviews/questions - should require auth', async () => {
      await request(app.getHttpServer())
        .get('/api/interviews/questions')
        .expect(401);
    });

    it('GET /api/interviews/questions - should return 5 questions', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/interviews/questions')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.questions).toHaveLength(5);
    });

    it('POST /api/interviews/submit - should submit answers', async () => {
      const mockInterview = {
        _id: 'interview1',
        userId: 'user1',
        qa: [{ question: 'Q1', answer: 'A1', order: 0 }],
        status: 'completed',
      };
      mockInterviewModel.findOneAndUpdate.mockResolvedValue(mockInterview);

      const res = await request(app.getHttpServer())
        .post('/api/interviews/submit')
        .set('Authorization', `Bearer ${token}`)
        .send({ qa: [{ question: 'Q1', answer: 'A1', order: 0 }] })
        .expect(201);

      expect(res.body.status).toBe('completed');
      interviewId = res.body._id;
    });
  });

  describe('Health', () => {
    it('GET /api/health - should return health status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      expect(res.body.status).toBeDefined();
    });
  });
});
