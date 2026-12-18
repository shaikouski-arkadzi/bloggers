import request from "supertest";
import express from "express";
import { ADMIN_LOGIN, ADMIN_PASSWORD } from "../settings/config";
import { setupApp } from "../setup-app";
import { db } from "../db";
import { LikeInputModel } from "../common/types";
import { Post } from "../posts/types";

const app = express();
setupApp(app);

const adminToken = Buffer.from(`${ADMIN_LOGIN}:${ADMIN_PASSWORD}`).toString(
  "base64",
);

const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

async function createUserAndLogin(login: string) {
  const userBody = {
    login,
    password: "password",
    email: `${login}@example.dev`,
  };

  const createResponse = await request(app)
    .post("/users")
    .set("Authorization", `Basic ${adminToken}`)
    .send(userBody)
    .expect(201);

  const loginResponse = await request(app)
    .post("/auth/login")
    .send({
      loginOrEmail: login,
      password: userBody.password,
    })
    .expect(200);

  return {
    id: createResponse.body.id as string,
    login,
    accessToken: loginResponse.body.accessToken as string,
  };
}

describe("PUT /posts/:id/like-status", () => {
  let createdPostId: string;

  const blogBody = {
    name: "string",
    description: "string",
    websiteUrl:
      "https://Bm1JGOWTQKCIPnNlT1t3guQwwleVwaU7mIVVo9WE6b-oMo3YROCnasIz2cEtnT.bAxypoZ1iQXXOsO1H0E40QYOCYVik",
  };
  const postBody = {
    title: "string",
    shortDescription: "string",
    content: "string",
    blogId: "",
  };

  let users: { id: string; login: string; accessToken: string }[];
  let newestLikes: { addedAt: string; userId: string; login: string }[];

  beforeAll(async () => {
    await db.connect();

    await request(app).delete("/testing/all-data").expect(204);

    const createBlogResponse = await request(app)
      .post("/blogs")
      .set("Authorization", `Basic ${adminToken}`)
      .send(blogBody)
      .expect(201);

    postBody.blogId = createBlogResponse.body.id;

    const createPostResponse = await request(app)
      .post("/posts")
      .set("Authorization", `Basic ${adminToken}`)
      .send(postBody)
      .expect(201);

    createdPostId = createPostResponse.body.id;

    users = [
      await createUserAndLogin("user1"),
      await createUserAndLogin("user2"),
    ];

    newestLikes = [...users].map((user) => ({
      addedAt: expect.stringMatching(isoDate),
      userId: user.id,
      login: user.login,
    }));
  }, 100000);

  afterAll(async () => {
    await db.disconnect();
  });

  it("should return 200 and post by id with Like", async () => {
    const likeStatusBody: LikeInputModel = {
      likeStatus: "Like",
    };

    await request(app)
      .put(`/posts/${createdPostId}/like-status`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .send(likeStatusBody)
      .expect(204);

    const response = await request(app)
      .get(`/posts/${createdPostId}`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(response.body).toEqual<Post>({
      id: createdPostId,
      title: postBody.title,
      shortDescription: postBody.shortDescription,
      content: postBody.content,
      blogId: postBody.blogId,
      blogName: blogBody.name,
      createdAt: expect.stringMatching(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      ),
      extendedLikesInfo: {
        likesCount: 1,
        dislikesCount: 0,
        myStatus: "Like",
        newestLikes: [newestLikes[0]],
      },
    });
  });

  it("should return 200 and post by id with DisLike", async () => {
    const likeStatusBody: LikeInputModel = {
      likeStatus: "Dislike",
    };

    await request(app)
      .put(`/posts/${createdPostId}/like-status`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .send(likeStatusBody)
      .expect(204);

    const response = await request(app)
      .get(`/posts/${createdPostId}`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(response.body).toEqual<Post>({
      id: createdPostId,
      title: postBody.title,
      shortDescription: postBody.shortDescription,
      content: postBody.content,
      blogId: postBody.blogId,
      blogName: blogBody.name,
      createdAt: expect.stringMatching(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      ),
      extendedLikesInfo: {
        likesCount: 0,
        dislikesCount: 1,
        myStatus: "Dislike",
        newestLikes: [],
      },
    });
  });

  it("should return 200 and comment by id with None likeStatus", async () => {
    const likeStatusBody: LikeInputModel = {
      likeStatus: "None",
    };

    await request(app)
      .put(`/posts/${createdPostId}/like-status`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .send(likeStatusBody)
      .expect(204);

    const response = await request(app)
      .get(`/posts/${createdPostId}`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(response.body).toEqual<Post>({
      id: createdPostId,
      title: postBody.title,
      shortDescription: postBody.shortDescription,
      content: postBody.content,
      blogId: postBody.blogId,
      blogName: blogBody.name,
      createdAt: expect.stringMatching(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      ),
      extendedLikesInfo: {
        likesCount: 0,
        dislikesCount: 0,
        myStatus: "None",
        newestLikes: [],
      },
    });
  });

  it("should return 200 and post by id with 2 likeStatus", async () => {
    const likeStatusBody: LikeInputModel = {
      likeStatus: "Like",
    };

    await request(app)
      .put(`/posts/${createdPostId}/like-status`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .send(likeStatusBody)
      .expect(204);

    await request(app)
      .put(`/posts/${createdPostId}/like-status`)
      .set("Authorization", `Bearer ${users[1].accessToken}`)
      .send(likeStatusBody)
      .expect(204);

    const response = await request(app)
      .get(`/posts/${createdPostId}`)
      .expect(200);

    expect(response.body).toEqual<Post>({
      id: createdPostId,
      title: postBody.title,
      shortDescription: postBody.shortDescription,
      content: postBody.content,
      blogId: postBody.blogId,
      blogName: blogBody.name,
      createdAt: expect.stringMatching(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      ),
      extendedLikesInfo: {
        likesCount: 2,
        dislikesCount: 0,
        myStatus: "None",
        newestLikes: newestLikes.reverse(),
      },
    });
  }, 10000);

  it("should return 404 if id not exist", async () => {
    await request(app)
      .get(`/posts/66d1f5a8c3e7429b8f1a6d30/like-status`)
      .expect(404);
  });
});
