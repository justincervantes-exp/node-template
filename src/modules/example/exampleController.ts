import { Request, Response } from "express";
import { z } from "zod";
import { CustomError, ErrorCode } from "../../common/errors.js";
import { generateSuccessResponse } from "../../common/response.js";
import { IExampleService } from "./interfaces/IExampleService.js";

/** Request schema for creating an example. */
const createExampleSchema = z.object({
  name: z.string().min(1, "name is required"),
});

/** HTTP boundary for the example feature. Throws CustomError; never hand-formats 500s. */
export class ExampleController {
  constructor(private readonly service: IExampleService) {}

  public list = async (_req: Request, res: Response): Promise<void> => {
    const items = await this.service.list();
    res.status(200).json(generateSuccessResponse(items, "Examples retrieved"));
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const item = await this.service.getById(req.params.id);
    res.status(200).json(generateSuccessResponse(item, "Example retrieved"));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const parsed = createExampleSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new CustomError(
        "Invalid request body",
        400,
        ErrorCode.VALIDATION,
        parsed.error.issues,
      );
    }
    const item = await this.service.create(parsed.data);
    res.status(201).json(generateSuccessResponse(item, "Example created", 201));
  };
}
