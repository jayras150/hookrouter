import { prisma } from "@/lib/prisma";

export async function getUserByClerkId(clerkId: string) {
  return prisma.user.findUnique({
    where: { clerkId },
    include: { alertSetting: true },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: { alertSetting: true },
  });
}

export async function upsertUserFromClerk(data: {
  clerkId: string;
  email: string;
  name: string;
  imageUrl?: string | null;
}) {
  const user = await prisma.user.upsert({
    where: { clerkId: data.clerkId },
    update: {
      email: data.email,
      name: data.name,
      imageUrl: data.imageUrl ?? null,
    },
    create: {
      clerkId: data.clerkId,
      email: data.email,
      name: data.name,
      imageUrl: data.imageUrl ?? null,
      alertSetting: {
        create: {},
      },
    },
  });
  return user;
}