import PropTypes from 'prop-types';
import clsx from 'clsx';

export function Card({ children, className, onClick }) {
  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      className={clsx(
        'rounded-xl bg-white shadow-card hover:shadow-card-hover transition-shadow duration-200 p-6',
        onClick && 'cursor-pointer text-left w-full',
        className
      )}
      onClick={onClick}
      {...(onClick ? { type: 'button' } : {})}
    >
      {children}
    </Component>
  );
}

Card.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  onClick: PropTypes.func,
};
