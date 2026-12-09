.PHONY: check docker-test logs

IMAGE_NAME ?= portfolio:local
CONTAINER_NAME ?= test-portfolio

check:
	cd backend && cargo fmt --check && cargo clippy -- -D warnings && cargo test

docker-test:
	docker build -t $(IMAGE_NAME) .
	docker rm -f $(CONTAINER_NAME) >/dev/null 2>&1 || true
	docker run -d -p 3000:3000 --name $(CONTAINER_NAME) $(IMAGE_NAME)
	@status=0; \
	ready=0; \
	for i in $$(seq 1 30); do \
		if curl -fsS http://localhost:3000/api/health >/dev/null 2>&1; then \
			ready=1; \
			break; \
		fi; \
		sleep 1; \
	done; \
	if [ "$$ready" -ne 1 ]; then \
		echo "Backend failed health check"; \
		docker logs $(CONTAINER_NAME) || true; \
		status=1; \
	else \
		(cd e2e && npx playwright test) || status=$$?; \
	fi; \
	docker rm -f $(CONTAINER_NAME) >/dev/null 2>&1 || true; \
	exit $$status

logs:
	docker logs -f $(CONTAINER_NAME)
