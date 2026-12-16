import { Types } from "mongoose";
import { injectable } from "inversify";
import { UserDocument, UserModel } from "../db/user.model";
import { UserDb, UserLoginAndId } from "../types";

@injectable()
export class UserCommandRepository {
  async save(user: UserDocument): Promise<string> {
    const result = await user.save();

    return result._id.toString();
  }

  async delete(id: string): Promise<void> {
    await UserModel.findByIdAndDelete(id);
  }

  async findById(id: Types.ObjectId | string): Promise<UserDocument | null> {
    const result = await UserModel.findById(id);

    if (!result) {
      return null;
    }

    return result;
  }

  async findByEmail(email: UserDb["email"]): Promise<UserDocument | null> {
    const result = await UserModel.findOne({ email });

    if (!result) {
      return null;
    }

    return result;
  }

  async findLoginsByIds(
    ids: Types.ObjectId[] | string[],
  ): Promise<UserLoginAndId[]> {
    const users = await UserModel.find({
      _id: { $in: ids },
    });

    const usersMap = new Map(
      users.map((user) => [
        user._id.toString(),
        {
          id: user._id.toString(),
          login: user.login,
        },
      ]),
    );

    return ids.map((id) => usersMap.get(id.toString())!);
  }
}
