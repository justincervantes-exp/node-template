import { CustomError, ErrorCode } from "../../common/errors.js";
import { ILogger } from "../../common/logger.js";
import { IPostgresClient } from "../../lib/db/postgres.js";
import {
  ICreateExampleInput,
  IExampleItem,
  IExampleService,
} from "./interfaces/IExampleService.js";

/** Canned data so the slice works end-to-end without a live database. */
const CANNED_ITEMS: IExampleItem[] = [
  { id: "1", name: "First example", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "2", name: "Second example", createdAt: "2026-01-02T00:00:00.000Z" },
];

/**
 * Example feature service. Demonstrates the dependency pattern (db + logger
 * injected via constructor) while returning canned/echo data only.
 */
export class ExampleService implements IExampleService {
  constructor(
    private readonly db: IPostgresClient,
    private readonly logger: ILogger,
  ) {}

  public async list(): Promise<IExampleItem[]> {
    // TODO(seam): replace canned data with a real query, e.g.:
    //   return this.db.query<IExampleItem>(
    //     "SELECT id, name, created_at AS \"createdAt\" FROM examples",
    //   );
    void this.db;
    this.logger.debug({ message: "ExampleService.list (returning canned data)" });
    return CANNED_ITEMS;
  }

  public async getById(id: string): Promise<IExampleItem> {
    // TODO(seam): fetch from Postgres instead of scanning canned data.
    const item = CANNED_ITEMS.find((candidate) => candidate.id === id);
    if (!item) {
      throw new CustomError(`Example '${id}' not found`, 404, ErrorCode.NOT_FOUND);
    }
    return item;
  }

  public async create(input: ICreateExampleInput): Promise<IExampleItem> {
    // TODO(seam): INSERT into Postgres and return the persisted row.
    this.logger.debug({ message: "ExampleService.create (echoing input)" });
    return {
      id: "generated-id",
      name: input.name,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
  }
}
