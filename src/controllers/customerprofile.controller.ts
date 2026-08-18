// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import customerProfileService from "../services/customerprofile.service";

// export async function getMeHandler(req: Request, res: Response) {
//   const { tenantId, customerId } = req.customerSession!;
//   const profile = await customerProfileService.getMe(tenantId, customerId);

//   res.status(StatusCodes.OK).json({
//     message: "Profile fetched",
//     data: profile,
//     success: true,
//   });
// }
