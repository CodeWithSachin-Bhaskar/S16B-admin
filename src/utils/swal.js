import Swal from 'sweetalert2';

export const adminSwal = Swal.mixin({
  customClass: {
    popup: 'rounded-0 shadow-lg border border-secondary-subtle',
    confirmButton: 'btn btn-primary btn-sm rounded-0 px-3 fw-bold mx-1',
    cancelButton: 'btn btn-outline-secondary btn-sm rounded-0 px-3 fw-bold mx-1',
    denyButton: 'btn btn-danger btn-sm rounded-0 px-3 fw-bold mx-1',
    input: 'form-control rounded-0',
  },
  buttonsStyling: false,
});

export async function swalConfirm({
  title = 'Are you sure?',
  text = '',
  confirmText = 'Yes, Confirm',
  cancelText = 'Cancel',
  icon = 'warning',
  confirmVariant = 'primary',
} = {}) {
  const btnCls =
    confirmVariant === 'danger'
      ? 'btn btn-danger btn-sm rounded-0 px-3 fw-bold mx-1'
      : confirmVariant === 'success'
      ? 'btn btn-success btn-sm rounded-0 px-3 fw-bold mx-1'
      : 'btn btn-primary btn-sm rounded-0 px-3 fw-bold mx-1';

  const result = await adminSwal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: true,
    customClass: {
      popup: 'rounded-0 shadow-lg border border-secondary-subtle',
      confirmButton: btnCls,
      cancelButton: 'btn btn-outline-secondary btn-sm rounded-0 px-3 fw-bold mx-1',
    },
  });
  return Boolean(result.isConfirmed);
}

export function swalToast(title, icon = 'success') {
  if (!title) return null;
  return Swal.fire({
    toast: true,
    position: 'top-end',
    icon,
    title: String(title),
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    customClass: {
      popup: 'rounded-0 shadow border border-secondary-subtle',
    },
  });
}

export function swalAlert({ title = 'Notice', text = '', icon = 'info' } = {}) {
  return adminSwal.fire({
    title,
    text,
    icon,
    confirmButtonText: 'OK',
  });
}

export default Swal;
