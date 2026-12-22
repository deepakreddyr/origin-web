#!/usr/bin/env bash
# Checks the server-rendered SEO of the subscription box pages.
#
# usage: BASE_URL=http://localhost:3001 BASKET_ID=<subscription item id> ./scripts/latitude/seo-check.sh
# Needs curl. Exits non-zero if any check fails.

set -u
BASE_URL="${BASE_URL:-http://localhost:3001}"
BASKET_ID="${BASKET_ID:?set BASKET_ID to a subscription box item id}"
failures=0

pass() { printf '  \033[32mPASS\033[0m %s\n' "$1"; }
fail() { printf '  \033[31mFAIL\033[0m %s\n' "$1"; failures=$((failures + 1)); }
has() { grep -q -- "$2" <<<"$1" && pass "$3" || fail "$3"; }
lacks() { grep -q -- "$2" <<<"$1" && fail "$3" || pass "$3"; }

echo "Listing /subscriptionbox"
html=$(curl -s -m 30 "$BASE_URL/subscriptionbox")
has "$html" '<title>Fruit &amp; Vegetable Subscription Box' 'title'
lacks "$html" 'Subscription Challenge' 'old "Subscription Challenge" title gone'
has "$html" 'rel="canonical" href="https://originfresh.in/subscriptionbox"' 'canonical'
has "$html" '"@type":"BreadcrumbList"' 'BreadcrumbList JSON-LD'
has "$html" '"@type":"Service"' 'Service JSON-LD'

echo "Plan page /subscriptionbox/build?basket=$BASKET_ID"
html=$(curl -s -m 30 "$BASE_URL/subscriptionbox/build?basket=$BASKET_ID")
echo "    $(grep -o '<title>[^<]*</title>' <<<"$html" | head -1)"
has "$html" '| Subscription Box | Origin Fresh</title>' 'basket title'
has "$html" "rel=\"canonical\" href=\"https://originfresh.in/subscriptionbox/build?basket=$BASKET_ID\"" 'per-basket canonical'
has "$html" '"@type":"Product"' 'Product JSON-LD'
has "$html" '"priceCurrency":"INR"' 'Offer with INR price'
has "$html" 'property="og:type" content="product"' 'og:type product'

echo "Plan page without a basket"
html=$(curl -s -m 30 "$BASE_URL/subscriptionbox/build")
has "$html" 'noindex' 'noindex when no basket is given'

echo
if [ "$failures" -eq 0 ]; then echo "All checks passed."; else echo "$failures check(s) failed."; exit 1; fi
