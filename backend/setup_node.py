import urllib.request
import zipfile
import os
import shutil

dest_dir = r"C:\Users\site1\AppData\Local\Programs\nodejs"
zip_path = r"C:\Users\site1\node.zip"
url = "https://nodejs.org/dist/v20.18.0/node-v20.18.0-win-x64.zip"

print(f"Downloading Node.js from {url}...")
urllib.request.urlretrieve(url, zip_path)
print("Download complete. Extracting...")

tmp_dir = r"C:\Users\site1\node_tmp"
with zipfile.ZipFile(zip_path, 'r') as zip_ref:
    zip_ref.extractall(tmp_dir)

os.makedirs(dest_dir, exist_ok=True)
src_folder = os.path.join(tmp_dir, "node-v20.18.0-win-x64")
for item in os.listdir(src_folder):
    s = os.path.join(src_folder, item)
    d = os.path.join(dest_dir, item)
    if os.path.exists(d):
        if os.path.isdir(d):
            shutil.rmtree(d)
        else:
            os.remove(d)
    shutil.move(s, d)

if os.path.exists(zip_path):
    os.remove(zip_path)
if os.path.exists(tmp_dir):
    shutil.rmtree(tmp_dir)

print(f"Node.js installed to {dest_dir}")
node_exe = os.path.join(dest_dir, "node.exe")
npm_cmd = os.path.join(dest_dir, "npm.cmd")
os.system(f'"{node_exe}" --version')
os.system(f'"{npm_cmd}" --version')
