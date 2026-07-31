import Role from "../db/models/role";
import BaseRepository from "./base.repository";

class RoleRepository extends BaseRepository<Role> {
  constructor() {
    super(Role);
  }

  async findByName(name: string) {
    return this.findOne({ name } as any);
  }
}

export default new RoleRepository();