export class ReportManager {
    // initializes references to form elements
    constructor({ formId, tasksContainerId, linksContainerId, galleryId, titleId, onImageDelete }) {
        this.form = document.getElementById(formId);
        this.tasksContainer = document.getElementById(tasksContainerId);
        this.linksContainer = document.getElementById(linksContainerId);
        this.gallery = document.getElementById(galleryId);
        this.titleElement = document.getElementById(titleId);
        this.summaryInput = document.getElementById('summary');

        // callback when user press image deleting icon
        this.onImageDelete = onImageDelete;
    }

    addTaskRow(task = { title: '', start_time: '', end_time: ''}) {
        const row = document.createElement('div');
        row.className = 'task-row';

        //generating structure of input fields for task
        row.innerHTML = `
            <input type="text" class="task-title" placeholder="Task name..." value="${task.title || ''}" required>
            <input type="time" class="task-start" value="${task.start_time || ''}">
            <input type="time" class="task-end" value="${task.end_time || ''}">
            <button type="button" class="btn-delete" title="Delete row">&times;</button>
        `;

        // button X deletes picked row from view
        row.querySelector('.btn-delete').addEventListener('click', () => {
            row.remove();
        });

        this.tasksContainer.appendChild(row);
    }

    addLinkRow(link = { label: '', url: '' }) {
        const row = document.createElement('div');
        row.className = 'link-row';

        // generating structure of input fields for link
        row.innerHTML = `
            <input type="text" class="link-label" placeholder="Description / Label..." value="${link.label || ''}">
            <input type="text" class="link-url" placeholder="https://..." value="${link.url || ''}" required>
            <button type="button" class="btn-delete" title="Delete row">&times;</button>
        `;

        // button X deletes picked row from view
        row.querySelector('.btn-delete').addEventListener('click', () => {
            row.remove();
        });

        this.linksContainer.appendChild(row);
    }

    renderDayReport(date, reportData) {
        // update right column header
        this.titleElement.textContent = `Report for: ${date}`;

        // reset form fields
        this.summaryInput.value = '';
        this.tasksContainer.innerHTML = '';
        this.linksContainer.innerHTML = '';
        this.gallery.innerHTML = '';

        // if there is no entry in db for a given day create a default empty task row
        if (!reportData) {
            this.addTaskRow();
            return;
        }

        // summary day replenishment
        this.summaryInput.value = reportData.summary || '';

        // tasks from db replenishment
        if (Array.isArray(reportData.tasks) && reportData.tasks.lenght > 0) {
            reportData.tasks.forEach(task => this.addTaskRow(task));
        } else {
            this.addTaskRow();
        }
        
        // saved links replenishment
        if (Array.isArray(reportData.links)) {
            reportData.links.forEach(link => this.addLinkRow(link));
        }

        // images replenishment
        if (Array.isArray(reportData.images)) {
            this.renderImages(reportData.images);
        }
    }

    renderImages(images) {
        this.gallery.innerHTML = '';

        images.forEach(img => {
            const wrapper = document.createElement('div');
            wrapper.className = 'image-wrapper';

            // uses path that backend returned
            wrapper.innerHTML = `
            <img src="${img.url || img.path || `/api/images/${img.id}`}" alt="${img.filename || 'report attachment'}">
            <button type="button" class="btn-remove-img" data-id="${img.id}" title="Delete image">&times;</button>
            `;

            // deleting picked image service
            wrapper.querySelector('.btn-remove-img').addEventListener('click', () => {
                if (confirm('Do you want to delete this photo?')) {
                    this.onImageDelete(img.id);
                }
            });

            this.gallery.appendChild(wrapper);
        });
    }

    getFormData(selectedDate) {
        // map the tasks to an array and discard rows that dont have title
        const tasks = Array.from(this.tasksContainer.querySelectorAll('.task-row'))
        .map(row => ({
            title: row.querySelector('.task-title').value.trim(),
            start_time: row.querySelector('.task-start').value,
            end_time: row.querySelector('.task-end').value
        }))
        .filter(t => t.title !== '');

        // map links row and discard those with empty URL adress
        const links = Array.from(this.linksContainer.querySelectorAll('.link-row'))
            .map(row => ({
                label: row.querySelector('.link-label').value.trim(),
                url: row.querySelector('.link-url').value.trim()
            }))
            .filter(l => l.url !== '');

            return {
                date: selectedDate,
                summary: this.summaryInput.value.trim(),
                tasks,
                links
        };
    }
}