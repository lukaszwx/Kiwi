import type { NextConfig } from "next";

// O frontend não recebe segredos nem credenciais do banco.
const configuracao: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:caminho*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
    ] }];
  }
};
export default configuracao;
