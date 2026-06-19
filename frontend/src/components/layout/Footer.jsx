import PropTypes from 'prop-types';

export function Footer({ className }) {
  return (
    <footer
      className={`text-center text-sm text-neutral-500 py-4 border-t border-neutral-200 bg-white ${className || ''}`}
    >
      &copy; 2024 SpendWise. Not financial advice.
    </footer>
  );
}

Footer.propTypes = {
  className: PropTypes.string,
};
