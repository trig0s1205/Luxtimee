-- Guarda de nuevo el token en claro para que el admin pueda ver y copiar
-- el enlace. Los enlaces ya entregados siguen valiendo por accessTokenHash;
-- accessToken queda null hasta que se genere un link nuevo.
ALTER TABLE "WholesaleAccess" ADD COLUMN "accessToken" TEXT;

CREATE UNIQUE INDEX "WholesaleAccess_accessToken_key" ON "WholesaleAccess"("accessToken");
