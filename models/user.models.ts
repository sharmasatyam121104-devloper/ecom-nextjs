import mongoose, { Schema, model, models, type Model } from "mongoose";
import bcrypt from "bcrypt";

export type UserRole = "user" | "admin";

export interface AddressInterface {
  mobile: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IUser extends mongoose.Document {
  fullname: string;
  email: string;
  password?: string;
  role: UserRole;
  address?: AddressInterface;
  comparePassword: (enteredPassword: string) => Promise<boolean>;
}

const addressSchema = new Schema<AddressInterface>(
  {
    mobile: { type: String, default: "" },
    street: { type: String, default: "" },
    area: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    pincode: { type: String, default: "" },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    fullname: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    // Optional so Google sign-in can create users without a password.
    password: {
      type: String,
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    address: {
      type: addressSchema,
      default: undefined,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (
  enteredPassword: string
): Promise<boolean> {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(enteredPassword, this.password);
};

const UserModel: Model<IUser> =
  (models.User as Model<IUser> | undefined) ??
  model<IUser>("User", userSchema);

export default UserModel;