import { injectable } from "inversify";
import { NewestLike } from "../../common/types";
import { PostsCommandRepository } from "../repositories";
import { UserCommandRepository } from "../../users/repositories";
import { mapNewestLikeWithLogin } from "../utils";

@injectable()
export class PostLikesService {
  constructor(
    private readonly postsCommandRepository: PostsCommandRepository,
    private readonly userCommandRepository: UserCommandRepository,
  ) {}

  async getNewestLikes(postId: string): Promise<NewestLike[]> {
    const last3Likes =
      await this.postsCommandRepository.findLast3PostLikeStatus(postId);

    if (!last3Likes?.length) {
      return [];
    }

    const last3LikesUsersIds = last3Likes.map((like) => like.userId);

    const last3LikesUsersLogins =
      await this.userCommandRepository.findLoginsByIds(last3LikesUsersIds);

    const newestLikes = last3Likes.reverse().map((lastLike) => {
      const userLogin = last3LikesUsersLogins.find(
        (user) => user.id === lastLike.userId.toString(),
      )!.login;

      return mapNewestLikeWithLogin(lastLike, userLogin);
    });

    return newestLikes;
  }
}
