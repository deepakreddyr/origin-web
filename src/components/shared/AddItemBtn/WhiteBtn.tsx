import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

const WhiteBtn = (props: any) => {
  const {
    isItemPresent,
    handleDecrease,
    quantity,
    handleIncrease,
    handleAddItem,
    isMangoPage,
    hasRipeness,
    increaseLabel,
    decreaseLabel
  } = props;
  const [dir, setDir] = useState<1 | -1>(1);

  const onIncrease = (e: any) => {
    setDir(1);
    handleIncrease(e);
  };

  const onDecrease = (e: any) => {
    setDir(-1);
    handleDecrease(e);
  };

  return (
    <motion.div
      onClick={!isItemPresent ? handleAddItem : undefined}
      className={`flex items-center ${isMangoPage ? 'h-[2.3vw] mob:h-[8.5vw]' : 'h-[2.6vw] mob:h-[9.5vw]'} rounded-full border-[2px] p-[.3vw] ${
        isItemPresent ? 'mob:px-[.5vw]' : 'px-[0.7vw] mob:px-[1.5vw]'
      } w-full justify-center ${
        isItemPresent ? 'border-primary-200 bg-white cursor-default' : 'border-transparent bg-primary cursor-pointer'
      }`}
    >
      {/* Minus */}
      {isItemPresent && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15 }}
          whileTap={{ scale: 0.82 }}
          type="button"
          aria-label={decreaseLabel}
          className={`${
            isMangoPage ? 'h-[1.6vw] w-[1.6vw] mob:h-[6vw] mob:w-[6vw]' : 'h-[1.8vw] w-[1.8vw] mob:h-[6vw] mob:w-[6vw]'
          } flex-shrink-0 rounded-full bg-primary text-black font-semibold flex items-center justify-center mr-[.4vw] mob:mr-[2vw]`}
          onClick={onDecrease}
        >
          <RemoveIcon
            sx={{
              fontSize: isMangoPage ? '1.1vw' : '1.2vw',
              stroke: 'currentColor',
              strokeWidth: 1.5,
              '@media (max-width: 600px)': {
                fontSize: isMangoPage ? '3.2vw' : '3.5vw'
              }
            }}
          />
        </motion.button>
      )}

      {/* Centre */}
      <div className="flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          {isItemPresent ? (
            <motion.p
              key={quantity}
              initial={{ opacity: 0, y: dir * 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: dir * -8 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className={`text-black font-semibold ${
                isMangoPage ? 'text-[0.9vw] mob:text-[3vw]' : 'text-[1vw] mob:text-[3.2vw]'
              } select-none min-w-[0.8vw] text-center`}
            >
              {quantity}
            </motion.p>
          ) : (
            <motion.div
              key="add-label"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="flex items-center justify-center"
            >
              <span
                className={`text-black font-bold ${
                  isMangoPage
                    ? 'text-[0.9vw] mob:text-[2.8vw] mx-[0.3vw]'
                    : 'text-[1.1vw] mob:text-[3.2vw] mx-[0.4vw] mob:mx-[0.8vw]'
                } whitespace-nowrap`}
              >
                Add
              </span>
              {(hasRipeness || props.hasOptions) && (
                <KeyboardArrowDownIcon
                  sx={{
                    fontSize: isMangoPage ? '1.5vw' : '1.4vw',
                    stroke: 'currentColor',
                    strokeWidth: 1,
                    '@media (max-width: 600px)': {
                      fontSize: isMangoPage ? '5vw' : '4.5vw'
                    }
                  }}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Plus */}
      {((!hasRipeness && !props.hasOptions) || isItemPresent) && (
        <motion.button
          whileTap={{ scale: 0.82 }}
          type="button"
          aria-label={increaseLabel}
          className={`flex-shrink-0 flex items-center justify-center rounded-full bg-primary text-black font-semibold ${
            isItemPresent
              ? `${isMangoPage ? 'h-[1.6vw] w-[1.6vw] mob:h-[6vw] mob:w-[6vw]' : 'h-[1.8vw] w-[1.8vw] mob:h-[6vw] mob:w-[6vw]'} ml-[.4vw] mob:ml-[2vw]`
              : `${isMangoPage ? 'h-[1.3vw] w-[1.3vw] mob:h-[6vw] mob:w-[6vw]' : 'h-[1.5vw] w-[1.5vw] mob:h-[6vw] mob:w-[6vw]'}`
          }`}
          onClick={isItemPresent ? onIncrease : handleAddItem}
        >
          <AddIcon
            sx={{
              fontSize: isMangoPage ? '1.1vw' : '1.2vw',
              stroke: 'currentColor',
              strokeWidth: 1.5,
              '@media (max-width: 600px)': {
                fontSize: isMangoPage ? '3.2vw' : '3.5vw'
              }
            }}
          />
        </motion.button>
      )}
    </motion.div>
  );
};

export default WhiteBtn;
