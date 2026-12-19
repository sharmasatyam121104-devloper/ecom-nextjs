import axios from "axios";

const fetcher = async <T = unknown>(url: string): Promise<T> => {
  try {
    const { data } = await axios.get<T>(url);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as
        | { message?: string; error?: string }
        | undefined;
      throw new Error(data?.message || data?.error || error.message);
    }
    throw error;
  }
};

export default fetcher;