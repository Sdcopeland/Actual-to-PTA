#!/bin/bash

# 1. Navigate exactly to your project folder
cd /home/sdc/Projects/actual-to-pta || exit

# 2. Run the Node script to download the latest PikaPod database
# (Note: if node is installed somewhere else, change this path. You can find it by typing 'which node' in your terminal)
/usr/bin/node export.js

# 3. Dynamically scan the new export and update the accounts file
awk '/^[[:space:]]+(Assets|Liabilities|Equity|Income|Expenses)/ {print "2000-01-01 open " $1}' actual_export.beancount | sort -u >accounts.beancount
