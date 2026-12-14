# Multi-stage: mismo artefacto para Fly / Railway / Render / servidor del plantel
FROM rust:1.85-bookworm AS builder

WORKDIR /app

COPY Cargo.toml ./
COPY src ./src
COPY migrations ./migrations
COPY tests ./tests

# Genera Cargo.lock en la imagen si aún no existe en el repo
RUN cargo build --release --bin cch-portal-api

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 appuser

COPY --from=builder /app/target/release/cch-portal-api /usr/local/bin/cch-portal-api

USER appuser

ENV BIND_ADDR=0.0.0.0:8080
ENV RUST_LOG=cch_portal_api=info,tower_http=info

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/api/v1/health || exit 1

CMD ["cch-portal-api"]
