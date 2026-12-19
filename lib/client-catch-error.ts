import axios from "axios";
import { getMessageApi } from "./antd-message";

const clientCatchError = (error: unknown) => {
  const message = getMessageApi();

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string }
      | undefined;

    return message.error(
      data?.message || data?.error || error.response?.statusText || "Server error"
    );
  }

  if (error instanceof Error && error.message) {
    return message.error(error.message);
  }

  return message.error("Something went wrong. Please try again.");
};

export default clientCatchError;