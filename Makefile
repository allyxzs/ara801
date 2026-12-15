.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara801 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara801 demo

grafico:
	./bin/ara801 grafico assets/grafico.svg

serve:
	./bin/ara801 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara801 grafico /tmp/ara801-grafico-check.svg
	diff assets/grafico.svg /tmp/ara801-grafico-check.svg
	./bin/ara801 demo > /dev/null

clean:
	rm -rf node_modules dist
