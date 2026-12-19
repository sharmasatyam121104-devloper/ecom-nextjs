import { Button, Result } from "antd";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <Result
          status="404"
          title="Page not found"
          subTitle="The page you're looking for doesn't exist or may have moved."
          extra={
            <Link href="/">
              <Button type="primary" size="large">
                Back to store
              </Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}