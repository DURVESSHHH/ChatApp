const chai = require('chai');
const chaiHttp = require('chai-http');
const { expect } = chai;

chai.use(chaiHttp);

const { app } = require('../server');
const User = require('../models/User');

describe('Auth API', () => {
  const testUser = { username: 'testuser_auth', password: 'password123' };

  // Make sure no leftover user from a previous failed run blocks registration.
  before(async () => {
    await User.deleteOne({ username: testUser.username });
  });

  after(async () => {
    await User.deleteOne({ username: testUser.username });
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user and set an auth cookie', async () => {
      const res = await chai.request(app).post('/api/auth/register').send(testUser);

      expect(res).to.have.status(201);
      expect(res.body).to.have.property('username', testUser.username);
      expect(res).to.have.cookie('token');
    });

    it('should reject registering the same username twice', async () => {
      const res = await chai.request(app).post('/api/auth/register').send(testUser);

      expect(res).to.have.status(409);
      expect(res.body.message).to.equal('Username already taken');
    });

    it('should reject registration with missing fields', async () => {
      const res = await chai.request(app).post('/api/auth/register').send({ username: 'nopass' });

      expect(res).to.have.status(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should log in with correct credentials', async () => {
      const res = await chai.request(app).post('/api/auth/login').send(testUser);

      expect(res).to.have.status(200);
      expect(res.body).to.have.property('username', testUser.username);
      expect(res).to.have.cookie('token');
    });

    it('should reject login with wrong password', async () => {
      const res = await chai
        .request(app)
        .post('/api/auth/login')
        .send({ username: testUser.username, password: 'wrongpass' });

      expect(res).to.have.status(401);
    });

    it('should reject login for a non-existent user', async () => {
      const res = await chai
        .request(app)
        .post('/api/auth/login')
        .send({ username: 'nobody_here', password: 'whatever123' });

      expect(res).to.have.status(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should reject when no auth cookie is present', async () => {
      const res = await chai.request(app).get('/api/auth/me');
      expect(res).to.have.status(401);
    });

    it('should return the username when authenticated', async () => {
      const agent = chai.request.agent(app);
      await agent.post('/api/auth/login').send(testUser);

      const res = await agent.get('/api/auth/me');
      expect(res).to.have.status(200);
      expect(res.body).to.have.property('username', testUser.username);

      agent.close();
    });
  });
});
