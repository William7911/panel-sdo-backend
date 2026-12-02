import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

const ADMIN = { email: 'admin@demo.com', password: 'Admin123!' };
const USER = { email: 'ana@demo.com', password: 'Usuario123!' };

describe('Auth, customers and users (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects requests without a session', async () => {
    await request(app.getHttpServer()).get('/api/customers').expect(401);
  });

  it('logs in, sets the cookie and reads the session', async () => {
    const agent = request.agent(app.getHttpServer());
    const login = await agent.post('/api/auth/login').send(ADMIN).expect(200);

    expect(login.body.data.user.email).toBe(ADMIN.email);
    expect(login.body.data.token).toEqual(expect.any(String));
    expect(login.headers['set-cookie']).toBeDefined();

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.data.user.role).toBe('admin');
  });

  it('rejects bad credentials and non-admin user listing', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ ...ADMIN, password: 'incorrecta' })
      .expect(401);

    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send(USER).expect(200);
    await agent.get('/api/users').expect(403);
  });

  it('creates, updates and deletes a customer', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send(ADMIN).expect(200);

    const created = await agent
      .post('/api/customers')
      .send({
        name: 'Cliente de prueba',
        email: 'prueba@cliente.com',
        company: 'Prueba Co',
        plan: 'pro',
        status: 'active',
        mrr: 250,
      })
      .expect(201);
    const id = created.body.data.id;

    const updated = await agent
      .patch(`/api/customers/${id}`)
      .send({ mrr: 500 })
      .expect(200);
    expect(updated.body.data.mrr).toBe(500);

    await agent.delete(`/api/customers/${id}`).expect(200);
    await agent.get(`/api/customers/${id}`).expect(404);
  });

  it('registers a new user, sets the cookie, rejects duplicates and logs in', async () => {
    const agent = request.agent(app.getHttpServer());
    const newUser = {
      name: 'María López',
      email: 'maria.nueva@demo.com',
      password: 'Password123!',
    };

    const registered = await agent
      .post('/api/auth/register')
      .send(newUser)
      .expect(201);

    expect(registered.body.data.user.email).toBe(newUser.email);
    expect(registered.body.data.user.role).toBe('user');
    expect(registered.body.data.token).toEqual(expect.any(String));
    expect(registered.headers['set-cookie']).toBeDefined();

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.data.user.name).toBe(newUser.name);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(newUser)
      .expect(409);

    await agent.post('/api/auth/logout').expect(200);
    await agent
      .post('/api/auth/login')
      .send({ email: newUser.email, password: newUser.password })
      .expect(200);
  });

  it('paginates customers without double-slicing', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send(ADMIN).expect(200);

    const page1 = await agent.get('/api/customers?page=1&pageSize=8').expect(200);
    const page2 = await agent.get('/api/customers?page=2&pageSize=8').expect(200);

    expect(page1.body.data).toHaveLength(8);
    expect(page2.body.data).toHaveLength(8);
    expect(page2.body.meta.total).toBeGreaterThan(8);
    expect(page2.body.data[0].id).not.toBe(page1.body.data[0].id);
  });

  it('allows admin to create, update and delete users', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send(ADMIN).expect(200);

    const created = await agent
      .post('/api/users')
      .send({
        name: 'Carlos Nuevo',
        email: 'carlos.nuevo@demo.com',
        password: 'Password123!',
        role: 'user',
      })
      .expect(201);
    const id = created.body.data.id;

    const updated = await agent
      .patch(`/api/users/${id}`)
      .send({ active: false })
      .expect(200);
    expect(updated.body.data.active).toBe(false);

    await agent.delete(`/api/users/${id}`).expect(200);
  });

  it('rejects invalid payloads with 400', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send(ADMIN).expect(200);
    await agent
      .post('/api/customers')
      .send({ name: 'x', email: 'no-es-correo', company: '' })
      .expect(400);
  });
});
