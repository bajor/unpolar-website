# ROOT is the tree to check: the working tree, or the staged copy the pre-commit hook makes.
ROOT ?= .
VENV := $(CURDIR)/.venv
PYTHON := $(VENV)/bin/python
NPM_STAMP := $(ROOT)/node_modules/.installed
_IS_DARWIN := $(filter Darwin,$(shell (uname -s || /usr/bin/uname -s || /bin/uname -s) 2>/dev/null))
_SHOULD_OFFLOAD := $(if $(and $(_IS_DARWIN),$(strip $(UNPOLAR_LINUX_HOST)),$(if $(filter 1,$(UNPOLAR_LOCAL_ONLY)),,yes),$(if $(filter .,$(ROOT)),yes,)),1,0)

export UNPOLAR_OFFLOAD_CMD = $(value CMD)

.DEFAULT_GOAL := test

test-local: check-local $(NPM_STAMP)
	cd $(ROOT) && npm test

ifeq ($(_SHOULD_OFFLOAD),1)
test:
	python3 tools/rex-offload -- make test-local
else
test: test-local
endif

$(NPM_STAMP): $(ROOT)/package.json $(ROOT)/package-lock.json
	cd $(ROOT) && npm ci && cp package-lock.json node_modules/.installed

browsers: $(NPM_STAMP)
	cd $(ROOT) && npx playwright install --with-deps chromium webkit

check-local: $(VENV)/installed
	$(PYTHON) -m unittest discover --start-directory $(ROOT)/tests
	$(PYTHON) $(ROOT)/scripts/check_site.py $(ROOT)/site
	$(PYTHON) $(ROOT)/scripts/check_style.py $(ROOT)/site

ifeq ($(_SHOULD_OFFLOAD),1)
check:
	python3 tools/rex-offload -- make check-local
else
check: check-local
endif

# The stamp is a copy of the installed requirements, so the hook's fresh staged copy
# reinstalls only when its content differs.
$(VENV)/installed: $(ROOT)/requirements.txt
	cmp -s $< $@ || { rm -rf $(VENV) \
	  && if command -v uv >/dev/null 2>&1; then \
	    uv venv --quiet --seed $(VENV) && uv pip install --quiet --python $(PYTHON) --require-hashes --requirement $<; \
	  else \
	    python3 -m venv $(VENV) && $(PYTHON) -m pip install --quiet --require-hashes --requirement $<; \
	  fi && cp $< $@; }

hooks:
	git config core.hooksPath .githooks

mac-preflight:
	python3 tools/rex-offload --mac-preflight

offload-check-host:
	python3 tools/rex-offload --check

offload-check:
	python3 tools/rex-offload -- make check-local

offload-test:
	python3 tools/rex-offload -- make test-local

offload-cmd:
	python3 tools/rex-offload --cmd-env UNPOLAR_OFFLOAD_CMD

.PHONY: test-local test check-local check hooks browsers mac-preflight offload-check-host offload-check offload-test offload-cmd
