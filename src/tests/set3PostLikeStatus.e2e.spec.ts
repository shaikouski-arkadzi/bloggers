import express from "express";
import request from "supertest";
import { ADMIN_LOGIN, ADMIN_PASSWORD } from "../settings/config";
import { setupApp } from "../setup-app";
import { db } from "../db";
import { LikeInputModel } from "../common/types";

const app = express();
setupApp(app);

describe("PUT /posts/:id/like-status — 3 users like the same post", () => {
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

  beforeAll(async () => {
    await db.connect();
    await request(app).delete("/testing/all-data").expect(204);
  }, 100_000);

  afterAll(async () => {
    await db.disconnect();
  });

  it("should return 3 likes on one post from 3 different users", async () => {
    const blogBody = {
      name: "Test blog",
      description: "Blog description",
      websiteUrl: "https://example.com",
    };

    const blogResponse = await request(app)
      .post("/blogs")
      .set("Authorization", `Basic ${adminToken}`)
      .send(blogBody)
      .expect(201);

    const postBody = {
      title: "Test post",
      shortDescription: "Short description",
      content: "Post content",
      blogId: blogResponse.body.id as string,
    };

    const postResponse = await request(app)
      .post("/posts")
      .set("Authorization", `Basic ${adminToken}`)
      .send(postBody)
      .expect(201);

    const postId: string = postResponse.body.id;
    const users = [
      await createUserAndLogin("user1"),
      await createUserAndLogin("user2"),
      await createUserAndLogin("user3"),
    ];

    const likeBody: LikeInputModel = { likeStatus: "Like" };

    for (const user of users) {
      await request(app)
        .put(`/posts/${postId}/like-status`)
        .set("Authorization", `Bearer ${user.accessToken}`)
        .send(likeBody)
        .expect(204);
    }

    const newestLikes = [...users].map((user) => ({
      addedAt: expect.stringMatching(isoDate),
      userId: user.id,
      login: user.login,
    }));

    const userResponse = await request(app)
      .get(`/posts/${postId}`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(userResponse.body.extendedLikesInfo).toEqual({
      likesCount: 3,
      dislikesCount: 0,
      myStatus: "Like",
      newestLikes: newestLikes.reverse(),
    });

    const postsResponse = await request(app)
      .get(`/posts`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(postsResponse.body.items[0].extendedLikesInfo).toEqual({
      likesCount: 3,
      dislikesCount: 0,
      myStatus: "Like",
      newestLikes,
    });

    const blogPostsResponse = await request(app)
      .get(`/blogs/${blogResponse.body.id}/posts`)
      .set("Authorization", `Bearer ${users[0].accessToken}`)
      .expect(200);

    expect(blogPostsResponse.body.items[0].extendedLikesInfo).toEqual({
      likesCount: 3,
      dislikesCount: 0,
      myStatus: "Like",
      newestLikes,
    });
  }, 100_000);
});
