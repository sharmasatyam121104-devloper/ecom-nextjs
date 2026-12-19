import { NextResponse } from "next/server";

const serverCatchError = (error: unknown, status: number = 500) => {
  console.error("[api] unhandled error:", error);

  const message =
    status < 500 && error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";

  return NextResponse.json({ message }, { status });
};

export default serverCatchError;