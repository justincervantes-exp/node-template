/** A single example resource. */
export interface IExampleItem {
  id: string;
  name: string;
  createdAt: string;
}

/** Input accepted when creating an example. */
export interface ICreateExampleInput {
  name: string;
}

/** Contract for the example feature's business logic. */
export interface IExampleService {
  list(): Promise<IExampleItem[]>;
  getById(id: string): Promise<IExampleItem>;
  create(input: ICreateExampleInput): Promise<IExampleItem>;
}
