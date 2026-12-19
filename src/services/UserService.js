const bcrypt = require("bcrypt");
const userRepository = require("../repositories/UserRepository");

class UserService {
  async create({ name, email, password }) {
    try {
      const passwordHash = await bcrypt.hash(password, 10);

      const user = await userRepository.create({
        name,
        email,
        password: passwordHash,
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
      };
    } catch (error) {
      console.error("Erro ao criar usuário:", {
        message: error.message,
        name: error.name,
        code: error.original?.code,
        errno: error.original?.errno,
        sqlMessage: error.original?.sqlMessage,
        sqlState: error.original?.sqlState,
      });

      throw error;
    }
  }
}

module.exports = new UserService();
