"use client";

import { UserInterface } from "@/interfaces/user.interface";
import fetcher from "@/lib/fetcher";
import { SearchOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Card, Empty, Input, Result, Skeleton, Tag } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import useSWR from "swr";

const Users = () => {
  const { data, isLoading, error } = useSWR<UserInterface[]>("/api/user", fetcher);
  const [query, setQuery] = useState("");

  if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;

  if (error) {
    return (
      <Result
        status="error"
        title="Could not load users"
        subTitle={error.message}
      />
    );
  }

  const users = (data ?? []).filter((user) => {
    const term = query.toLowerCase();
    return (
      !term ||
      user.fullname?.toLowerCase().includes(term) ||
      user.email?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Users</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Everyone who registered on the store.
          </p>
        </div>
        <Input
          allowClear
          size="large"
          prefix={<SearchOutlined className="text-slate-400" />}
          placeholder="Search by name or email..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full sm:w-72!"
        />
      </div>

      <p className="text-sm text-slate-500">
        {users.length} user{users.length === 1 ? "" : "s"}
        {query ? ` matching “${query}”` : ""}
      </p>

      {users.length === 0 ? (
        <Empty
          description={
            query ? `No users match “${query}”` : "No users yet"
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {users.map((user) => (
            <Card
              key={user._id}
              hoverable
              className="rounded-2xl! border-slate-200! transition hover:shadow-lg!"
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <Avatar
                  size={72}
                  src={user.image || undefined}
                  icon={<UserOutlined />}
                  className="bg-indigo-500! text-2xl!"
                >
                  {user.fullname?.charAt(0)?.toUpperCase()}
                </Avatar>

                <div className="min-w-0">
                  <p className="truncate text-base font-semibold capitalize text-slate-900">
                    {user.fullname}
                  </p>
                  <p className="truncate text-sm text-slate-500">{user.email}</p>
                </div>

                <Tag
                  color={user.role === "admin" ? "gold" : "geekblue"}
                  className="rounded-full! capitalize"
                >
                  {user.role}
                </Tag>

                <p className="text-xs text-slate-400">
                  Joined {dayjs(user.createdAt).format("DD MMM YYYY")}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Users;