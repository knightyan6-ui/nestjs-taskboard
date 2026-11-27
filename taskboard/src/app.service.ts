import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
   getHello() {
     return { name: 'taskboard', version: '0.0.1', uptime: Math.round(process.uptime()) };
   }
}
