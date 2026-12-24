import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { subjectModel } from './subject.model.js';

export const subjectController = createCrudController(subjectModel, { resourceName: 'Subject', withListFilters: true });
