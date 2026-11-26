// // import { Request, Response, NextFunction } from "express";
// // import { StatusCodes } from "http-status-codes";
// // import userService from "../services/user.service";
// // import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// // import { UnauthorizedError } from "../utils/errors/app.error";

// // function requireCreatorContext(req: Request) {
// //   const tenantId = req.user?.tenantId;
// //   if (!tenantId) {
// //     throw new UnauthorizedError("No tenant context on this request");
// //   }
// //   return {
// //     tenantId,
// //     userId: req.user!.id, // NEW - needed by userService's self-action guard
// //     role: req.user!.role,
// //     locationIds: req.user!.locationIds,
// //   };
// // }

// // export async function createUserHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const user = await userService.createUser(creator, req.body as CreateUserDTO);

// //   res.status(StatusCodes.CREATED).json({
// //     message: "User created successfully",
// //     data: user,
// //     success: true,
// //   });
// // }

// // // NEW
// // export async function updateUserHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const user = await userService.updateUser(
// //     creator,
// //     req.params.id,
// //     req.body as UpdateUserDTO,
// //   );

// //   res.status(StatusCodes.OK).json({
// //     message: "User updated successfully",
// //     data: user,
// //     success: true,
// //   });
// // }

// // export async function listUsersHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const page = req.query.page ? Number(req.query.page) : undefined;
// //   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
// //   const result = await userService.listUsers(creator, { page, pageSize });

// //   res.status(StatusCodes.OK).json({
// //     message: "Users found successfully",
// //     data: result.users,
// //     pagination: result.pagination,
// //     success: true,
// //   });
// // }

// // export async function getUserByIdHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const user = await userService.getUserById(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "User found successfully",
// //     data: user,
// //     success: true,
// //   });
// // }

// // export async function deactivateUserHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const user = await userService.deactivateUser(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "User deactivated successfully",
// //     data: user,
// //     success: true,
// //   });
// // }

// // export async function reactivateUserHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   const user = await userService.reactivateUser(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "User reactivated successfully",
// //     data: user,
// //     success: true,
// //   });
// // }

// // export async function deleteUserHandler(
// //   req: Request,
// //   res: Response,
// //   next: NextFunction,
// // ) {
// //   const creator = requireCreatorContext(req);
// //   await userService.deleteUser(creator, req.params.id);

// //   res.status(StatusCodes.OK).json({
// //     message: "User deleted successfully",
// //     data: null,
// //     success: true,
// //   });
// // }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import userService from "../services/user.service";
// import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id, // NEW - needed by userService's self-action guard
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.createUser(creator, req.body as CreateUserDTO);

//   res.status(StatusCodes.CREATED).json({
//     message: "User created successfully",
//     data: user,
//     success: true,
//   });
// }

// // NEW
// export async function updateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.updateUser(
//     creator,
//     req.params.id,
//     req.body as UpdateUserDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "User updated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function listUsersHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await userService.listUsers(creator, { page, pageSize });

//   res.status(StatusCodes.OK).json({
//     message: "Users found successfully",
//     data: result.users,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getUserByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.getUserById(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User found successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function deactivateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.deactivateUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User deactivated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function reactivateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.reactivateUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User reactivated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function deleteUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   await userService.deleteUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User deleted successfully",
//     data: null,
//     success: true,
//   });
// }

// // Phase 1C - end a lockout early (too many wrong passwords).
// export async function unlockUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const result = await userService.unlockUser(creator, req.params.id);
//   res.status(StatusCodes.OK).json({
//     message: "User unlocked",
//     data: result,
//     success: true,
//   });
// }

// import { Request, Response, NextFunction } from "express";
// import { StatusCodes } from "http-status-codes";
// import userService from "../services/user.service";
// import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
// import { UnauthorizedError } from "../utils/errors/app.error";

// function requireCreatorContext(req: Request) {
//   const tenantId = req.user?.tenantId;
//   if (!tenantId) {
//     throw new UnauthorizedError("No tenant context on this request");
//   }
//   return {
//     tenantId,
//     userId: req.user!.id, // NEW - needed by userService's self-action guard
//     role: req.user!.role,
//     locationIds: req.user!.locationIds,
//   };
// }

// export async function createUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.createUser(creator, req.body as CreateUserDTO);

//   res.status(StatusCodes.CREATED).json({
//     message: "User created successfully",
//     data: user,
//     success: true,
//   });
// }

// // NEW
// export async function updateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.updateUser(
//     creator,
//     req.params.id,
//     req.body as UpdateUserDTO,
//   );

//   res.status(StatusCodes.OK).json({
//     message: "User updated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function listUsersHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const page = req.query.page ? Number(req.query.page) : undefined;
//   const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
//   const result = await userService.listUsers(creator, { page, pageSize });

//   res.status(StatusCodes.OK).json({
//     message: "Users found successfully",
//     data: result.users,
//     pagination: result.pagination,
//     success: true,
//   });
// }

// export async function getUserByIdHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.getUserById(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User found successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function deactivateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.deactivateUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User deactivated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function reactivateUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   const user = await userService.reactivateUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User reactivated successfully",
//     data: user,
//     success: true,
//   });
// }

// export async function deleteUserHandler(
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) {
//   const creator = requireCreatorContext(req);
//   await userService.deleteUser(creator, req.params.id);

//   res.status(StatusCodes.OK).json({
//     message: "User deleted successfully",
//     data: null,
//     success: true,
//   });
// }

import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import userService from "../services/user.service";
import { CreateUserDTO, UpdateUserDTO } from "../dto/user.dto";
import { UnauthorizedError, BadRequestError } from "../utils/errors/app.error";

function requireCreatorContext(req: Request) {
  const tenantId = req.user?.tenantId;
  if (!tenantId) {
    throw new UnauthorizedError("No tenant context on this request");
  }
  return {
    tenantId,
    userId: req.user!.id, // NEW - needed by userService's self-action guard
    role: req.user!.role,
    locationIds: req.user!.locationIds,
  };
}

export async function createUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const user = await userService.createUser(creator, req.body as CreateUserDTO);

  res.status(StatusCodes.CREATED).json({
    message: "User created successfully",
    data: user,
    success: true,
  });
}

// NEW
export async function updateUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const user = await userService.updateUser(
    creator,
    req.params.id,
    req.body as UpdateUserDTO,
  );

  res.status(StatusCodes.OK).json({
    message: "User updated successfully",
    data: user,
    success: true,
  });
}

export async function listUsersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const page = req.query.page ? Number(req.query.page) : undefined;
  const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;
  const result = await userService.listUsers(creator, { page, pageSize });

  res.status(StatusCodes.OK).json({
    message: "Users found successfully",
    data: result.users,
    pagination: result.pagination,
    success: true,
  });
}

export async function getUserByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const user = await userService.getUserById(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "User found successfully",
    data: user,
    success: true,
  });
}

export async function deactivateUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const user = await userService.deactivateUser(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "User deactivated successfully",
    data: user,
    success: true,
  });
}

export async function reactivateUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const user = await userService.reactivateUser(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "User reactivated successfully",
    data: user,
    success: true,
  });
}

export async function deleteUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  await userService.deleteUser(creator, req.params.id);

  res.status(StatusCodes.OK).json({
    message: "User deleted successfully",
    data: null,
    success: true,
  });
}

// Phase 1C - end a lockout early (too many wrong passwords).
export async function unlockUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const result = await userService.unlockUser(creator, req.params.id);
  res.status(StatusCodes.OK).json({
    message: "User unlocked",
    data: result,
    success: true,
  });
}

// NEW - "is this username free in my company?" (staff form, as you type).
export async function checkUsernameHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const username = String(req.query.username ?? "");
  if (!username.trim() || username.length > 100) {
    throw new BadRequestError("username is required");
  }
  const result = await userService.checkUsernameAvailable(creator, username);
  res.status(StatusCodes.OK).json({
    message: "OK",
    data: result,
    success: true,
  });
}

// NEW - a few free username ideas from the person's name.
export async function suggestUsernamesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const creator = requireCreatorContext(req);
  const name = String(req.query.name ?? "").trim();
  if (!name || name.length > 150) {
    throw new BadRequestError("name is required");
  }
  const result = await userService.suggestUsernames(creator, name);
  res.status(StatusCodes.OK).json({
    message: "OK",
    data: result,
    success: true,
  });
}
