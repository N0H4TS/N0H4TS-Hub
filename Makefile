.PHONY: help build run clean dist

help:
	@echo "n0h4ts Hub — CTF Challenge"
	@echo ""
	@echo "Usage:"
	@echo "  make build   - Build Docker image"
	@echo "  make run     - Start the challenge"
	@echo "  make clean   - Stop and remove containers"
	@echo "  make dist    - Create distribution zip for players"

build:
	@echo "Building Docker image..."
	docker compose build
	@echo "Done."

run:
	@docker compose down -v 2>/dev/null || true
	@docker compose up --build -d
	@echo "Waiting for initialisation..."
	@sleep 5
	@echo ""
	@echo "n0h4ts Hub is running:"
	@echo "  http://localhost:9901"
	@echo ""
	@docker ps --filter "name=n0h4ts-hub" --format "  {{.Names}}: {{.Status}}"

clean:
	@echo "Stopping containers..."
	@docker compose down -v 2>/dev/null || true
	@echo "Done."

dist:
	@echo "Creating distribution zip..."
	@rm -f dist-n0h4ts-hub.zip
	@cd service && zip -r ../dist-n0h4ts-hub.zip . \
		-x "node_modules/*" "data/*" "*.db" ".dockerignore"
	@echo "Created dist-n0h4ts-hub.zip"
