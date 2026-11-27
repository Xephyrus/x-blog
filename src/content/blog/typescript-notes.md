---
title: "写给自己的 TypeScript 实用备忘"
pubDate: 2026-07-28
description: "日常开发里最常用的 TS 技巧：窄化、工具类型、satisfies 与类型安全的配置对象。"
author: "Xephyrus"
heroImage: "../../assets/Gemini_Generated_Image_Typescript.jpg"
category: "前端基础"
tags: ["TypeScript", "JavaScript", "备忘"]
---

TypeScript 文档很长，但真正天天用到的往往就那么几招。下面是我给自己整理的一份短备忘，方便回头查阅。

## 1. 用窄化代替断言

优先让编译器自己推断，而不是随手 `as`：

```ts
function printId(id: string | number) {
  if (typeof id === "string") {
    console.log(id.toUpperCase());
    return;
  }
  console.log(id.toFixed(2));
}
```

自定义类型守卫在处理对象联合时特别有用：

```ts
type Ok = { ok: true; data: string };
type Err = { ok: false; error: string };

function isOk(r: Ok | Err): r is Ok {
  return r.ok;
}
```

## 2. 善用内置工具类型

| 类型 | 用途 |
|------|------|
| `Partial<T>` | 全部可选，适合 patch 更新 |
| `Pick<T, K>` | 挑字段，适合表单子集 |
| `Omit<T, K>` | 去掉字段，适合隐藏敏感信息 |
| `Record<K, V>` | 字典结构，适合映射表 |

```ts
type User = { id: string; name: string; email: string };
type UserPreview = Pick<User, "id" | "name">;
```

## 3. `satisfies`：既要推断，又要约束

`as const` 能保留字面量，但容易丢掉「必须符合某形状」的检查；`satisfies` 可以两边兼顾：

```ts
const routes = {
  home: "/",
  blog: "/blog",
  about: "/about",
} as const satisfies Record<string, `/${string}`>;

// routes.blog 的类型是 "/blog"，而不是 string
```

## 4. 配置对象：先定义类型再写值

```ts
type Theme = "light" | "dark" | "auto";

interface SiteConfig {
  title: string;
  theme: Theme;
  features: {
    rss: boolean;
    tags: boolean;
  };
}

export const siteConfig = {
  title: "Xephyrus's Blog",
  theme: "auto",
  features: { rss: true, tags: true },
} satisfies SiteConfig;
```

这样改字段名或漏写属性时，编辑器会立刻报错。

## 5. 少用 `any`，多用 `unknown`

外部输入（`JSON.parse`、第三方回调）先当成 `unknown`，再收窄：

```ts
function parseUser(raw: unknown) {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "name" in raw &&
    typeof (raw as { name: unknown }).name === "string"
  ) {
    return { name: (raw as { name: string }).name };
  }
  throw new Error("Invalid user");
}
```

生产项目里也可以上 Zod 等 schema 库，和 Astro Content Collections 的思路类似。

## 小结

TS 的价值不在「类型体操」，而在于：**让非法状态更难写出来**。把窄化、工具类型和 `satisfies` 用熟，日常代码质量会稳定很多。

有更好用的小技巧也欢迎留言分享（或到 GitHub 提 Issue）。
