#!/bin/sh
# 更新 index.html 裡的檔案版本號，避免瀏覽器用到舊快取
cd "$(dirname "$0")" && v=$(date +%y%m%d%H%M) && sed -i -E "s/\?v=[A-Za-z0-9]+\"/?v=$v\"/g" index.html && echo "v=$v"
