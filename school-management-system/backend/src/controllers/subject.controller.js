import { createCrudController } from './_crud.controller.js';
import { subjectModel } from '../models/subject.model.js';

export const subjectController = createCrudController(subjectModel, { resourceName: 'Subject', withListFilters: true });
