const chai = require('chai');
const chaiHttp = require('chai-http');
const { expect } = chai;

chai.use(chaiHttp);

const { app } = require('../server');
const User = require('../models/User');
const Message = require('../models/Message');

describe('Message API', () => {
  const testUser = { username: 'testuser_msgs', password: 'password123' };

  before(async () => {
    await User.deleteOne({ username: testUser.username });
    await Message.deleteMany({ sender: testUser.username });
  });

  after(async () => {
    await User.deleteOne({ username: testUser.username });
    await Message.deleteMany({ sender: testUser.username });
  });

  describe('GET /api/messages', () => {
    it('should reject unauthenticated requests', async () => {
      const res = await chai.request(app).get('/api/messages');
      expect(res).to.have.status(401);
    });

    it('should return persisted chat history for an authenticated user', async () => {
      const agent = chai.request.agent(app);
      await agent.post('/api/auth/register').send(testUser);

      await Message.create({ sender: testUser.username, content: 'Hello from test suite' });

      const res = await agent.get('/api/messages');
      expect(res).to.have.status(200);
      expect(res.body).to.be.an('array');

      const found = res.body.find((m) => m.content === 'Hello from test suite');
      expect(found).to.exist;
      expect(found.sender).to.equal(testUser.username);

      agent.close();
    });
  });
});
