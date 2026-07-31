import {
  Model,
  CreationAttributes,
  ModelStatic,
  WhereOptions,
  FindOptions,
  Transaction,
  LOCK,
} from "sequelize";

interface QueryOptions {
  transaction?: Transaction;
  lock?: LOCK;
}

abstract class BaseRepository<T extends Model> {
  protected model: ModelStatic<T>;

  constructor(model: ModelStatic<T>) {
    this.model = model;
  }

  async findById(
    id: string,
    options: FindOptions<T> & QueryOptions = {}
  ): Promise<T | null> {
    return this.model.findByPk(id, options);
  }

  async findOne(
    where: WhereOptions<T>,
    options: FindOptions<T> & QueryOptions = {}
  ): Promise<T | null> {
    return this.model.findOne({ where, ...options });
  }

  async findAll(
    options: FindOptions<T> & QueryOptions = {}
  ): Promise<T[]> {
    return this.model.findAll(options);
  }

  async count(where: WhereOptions<T> = {}): Promise<number> {
    return this.model.count({ where });
  }

  async exists(where: WhereOptions<T>): Promise<boolean> {
    const record = await this.model.findOne({ where, attributes: ["id"] as any });
    return record !== null;
  }

  async create(
    data: CreationAttributes<T>,
    options: QueryOptions = {}
  ): Promise<T> {
    return this.model.create(data, options);
  }

  async bulkCreate(
    data: CreationAttributes<T>[],
    options: QueryOptions = {}
  ): Promise<T[]> {
    return this.model.bulkCreate(data, options);
  }

  async update(
    id: string,
    data: Partial<T>,
    options: QueryOptions = {}
  ): Promise<T> {
    const record = await this.model.findByPk(id, {
      transaction: options.transaction,
      lock: options.lock,
    });
    if (!record) {
      throw new Error(`${this.model.name} with id ${id} not found`);
    }
    record.set(data);
    await record.save({ transaction: options.transaction });
    return record;
  }

  async delete(
    whereOptions: WhereOptions<T>,
    options: QueryOptions = {}
  ): Promise<void> {
    const deletedCount = await this.model.destroy({
      where: whereOptions,
      transaction: options.transaction,
    });
    if (deletedCount === 0) {
      throw new Error(
        `${this.model.name} not found for deletion with options: ${JSON.stringify(
          whereOptions
        )}`
      );
    }
  }

  // Only meaningful on paranoid (soft-delete) models - undoes a delete()
  async restore(whereOptions: WhereOptions<T>): Promise<void> {
    await (this.model as any).restore({ where: whereOptions });
  }
}

export default BaseRepository;