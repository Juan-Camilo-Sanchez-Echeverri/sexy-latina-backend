import * as fs from 'node:fs/promises';
import * as path from 'node:path';

import { Injectable } from '@nestjs/common';

import { generateFileNameAndPath } from '@common/helpers';

import { IStorageStrategy } from '../interfaces/storage.interface';

@Injectable()
export class LocalStrategy implements IStorageStrategy {
  private readonly baseDirectory = path.resolve(process.cwd());

  async saveFile(
    buffer: Buffer,
    folder: string,
    filename: string,
  ): Promise<string> {
    const extFromPath = path.extname(folder);
    const ext = filename ? path.extname(filename) : '';

    const relPath = extFromPath
      ? folder.replace(/^\/+/, '')
      : generateFileNameAndPath(ext, folder);

    const fullPath = this.resolveSafePath(relPath);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });

    await fs.writeFile(fullPath, buffer);

    buffer.fill(0);

    return `/${relPath}`;
  }

  private resolveSafePath(inputPath: string): string {
    const resolved = path.resolve(this.baseDirectory, inputPath);
    if (!resolved.startsWith(this.baseDirectory)) {
      throw new Error(`Path traversal detected: ${inputPath}`);
    }
    return resolved;
  }

  async deleteFile(pathFile: string): Promise<void> {
    const fullPath = this.resolveSafePath(pathFile);
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      console.error(`Failed to delete file: ${fullPath}`, err);
    }
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      const absolutePath = this.resolveSafePath(filePath);
      await fs.access(absolutePath, fs.constants.F_OK | fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  async deleteFolder(pathFolder: string): Promise<void> {
    const absolutePath = this.resolveSafePath(pathFolder);

    try {
      await fs.rm(absolutePath, { recursive: true, force: true });
    } catch {
      console.error(
        `rm failed for ${absolutePath}. Falling back to manual delete.`,
      );
      await this.deleteFolderRecursive(absolutePath);
    }
  }

  getFileUrl(pathFile: string): string {
    return `/${pathFile.replace(/\\/g, '/').replace(/^\/+/, '')}`;
  }

  private async deleteFolderRecursive(folderPath: string): Promise<void> {
    const relativePath = path.relative(this.baseDirectory, folderPath);
    const exists = await this.exists(relativePath);

    if (exists) {
      const entries = await fs.readdir(folderPath, { withFileTypes: true });

      await Promise.all(
        entries.map(async (entry) => {
          const fullPath = path.join(folderPath, entry.name);
          if (entry.isDirectory()) {
            await this.deleteFolderRecursive(fullPath);
          } else {
            await fs.unlink(fullPath);
          }
        }),
      );

      await fs.rmdir(folderPath);
    }
  }
}
