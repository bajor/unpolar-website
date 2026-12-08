# ROOT is the tree to check: the working tree, or the staged copy the pre-commit hook makes.
ROOT ?= .
VENV := $(CURDIR)/.venv
PYTHON := $(VENV)/bin/python
NPM_STAMP := $(ROOT)/node_modules/.installed

test: check $(NPM_STAMP)
	cd $(ROOT) && npm test

$(NPM_STAMP): $(ROOT)/package.json $(ROOT)/package-lock.json
	cd $(ROOT) && npm ci && cp package-lock.json node_modules/.installed

browsers: $(NPM_STAMP)
	cd $(ROOT) && npx playwright install --with-deps chromium webkit

check: $(VENV)/installed
	$(PYTHON) -m unittest discover --start-directory $(ROOT)/tests
	$(PYTHON) $(ROOT)/scripts/check_site.py $(ROOT)/site
	$(PYTHON) $(ROOT)/scripts/check_style.py $(ROOT)/site

# The stamp is a copy of the installed requirements, so the hook's fresh staged copy
# reinstalls only when its content differs.
$(VENV)/installed: $(ROOT)/requirements.txt
	cmp -s $< $@ || { python3 -m venv $(VENV) \
	  && $(PYTHON) -m pip install --quiet --require-hashes --requirement $< && cp $< $@; }

hooks:
	git config core.hooksPath .githooks

.PHONY: test check hooks browsers
