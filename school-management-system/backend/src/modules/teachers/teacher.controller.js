import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { teacherModel } from './teacher.model.js';

export const teacherController = createCrudController(teacherModel, { resourceName: 'Teacher', withListFilters: true });
